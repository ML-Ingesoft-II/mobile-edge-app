package co.edu.unal.tire.detectorojos

import android.content.Context
import android.graphics.Bitmap
import android.graphics.Matrix
import android.os.Handler
import android.os.Looper
import android.os.SystemClock
import android.util.Log
import androidx.camera.core.CameraSelector
import androidx.camera.core.ImageAnalysis
import androidx.camera.core.ImageProxy
import androidx.camera.core.Preview
import androidx.camera.lifecycle.ProcessCameraProvider
import androidx.camera.view.PreviewView
import androidx.core.content.ContextCompat
import androidx.lifecycle.Lifecycle
import androidx.lifecycle.LifecycleOwner
import com.google.mediapipe.framework.image.BitmapImageBuilder
import com.google.mediapipe.tasks.core.BaseOptions
import com.google.mediapipe.tasks.vision.core.RunningMode
import com.google.mediapipe.tasks.vision.facelandmarker.FaceLandmarker
import expo.modules.kotlin.AppContext
import expo.modules.kotlin.viewevent.EventDispatcher
import expo.modules.kotlin.views.ExpoView
import java.nio.ByteBuffer
import java.util.concurrent.ExecutorService
import java.util.concurrent.Executors

private const val MODELO = "face_landmarker.task"
private const val REVISION_MS = 2000L
private const val ESPERA_MS = 3000L // sin cuadros por este tiempo, se vuelve a conectar
private const val MAX_FALLAS = 10
private const val MAX_INTENTOS = 4

// Puntos de cada ojo en la malla de MediaPipe, en el orden p1..p6 del modelo de visión
private val OJOS = intArrayOf(33, 160, 158, 133, 153, 144, 362, 385, 387, 263, 373, 380)

// Muestra la cámara frontal y busca el rostro en cada cuadro.
// Las imágenes se procesan en el teléfono: no se guardan ni se envían (RNF-04).
class VistaOjos(context: Context, appContext: AppContext) : ExpoView(context, appContext) {
  private val onPuntos by EventDispatcher<Map<String, Any?>>()
  private val onFalla by EventDispatcher()

  private val vistaPrevia = PreviewView(context).apply {
    implementationMode = PreviewView.ImplementationMode.COMPATIBLE
    scaleType = PreviewView.ScaleType.FILL_CENTER
  }
  private val principal = Handler(Looper.getMainLooper())
  private var hilo: ExecutorService? = null
  private var camaras: ProcessCameraProvider? = null
  private var previa: Preview? = null
  private var analisis: ImageAnalysis? = null

  // estas dos solo se usan en el hilo de análisis
  private var detector: FaceLandmarker? = null
  private var ultimaMarca = 0L
  private var fallas = 0

  @Volatile private var ultimoCuadro = 0L
  @Volatile private var intentos = 0 // conexiones seguidas sin recibir un cuadro
  private var ultimoIntento = 0L

  // expo-camera apaga todas las cámaras cuando se cierra su pantalla.
  // Si dejan de llegar cuadros, se vuelve a conectar.
  private val vigilante = object : Runnable {
    override fun run() {
      if (hilo == null) return
      val ahora = SystemClock.elapsedRealtime()
      if (!enPantalla()) {
        // en segundo plano la cámara se apaga sola; al volver se espera de nuevo
        ultimoIntento = ahora
      } else if (ahora - maxOf(ultimoCuadro, ultimoIntento) > ESPERA_MS) {
        if (intentos < MAX_INTENTOS) conectar()
        else avisarFalla("La cámara no responde")
      }
      principal.postDelayed(this, REVISION_MS)
    }
  }

  init {
    addView(vistaPrevia, LayoutParams(LayoutParams.MATCH_PARENT, LayoutParams.MATCH_PARENT))
  }

  override val shouldUseAndroidLayout = true

  override fun onAttachedToWindow() {
    super.onAttachedToWindow()
    if (hilo != null) return
    hilo = Executors.newSingleThreadExecutor().also { it.execute { crearDetector() } }
    intentos = 0
    conectar()
    principal.postDelayed(vigilante, REVISION_MS)
  }

  override fun onDetachedFromWindow() {
    detener()
    super.onDetachedFromWindow()
  }

  fun detener() {
    val h = hilo ?: return
    hilo = null
    principal.removeCallbacks(vigilante)
    soltarCamara()
    h.execute {
      detector?.close()
      detector = null
    }
    h.shutdown()
  }

  private fun crearDetector() {
    try {
      val bytes = context.assets.open(MODELO).use { it.readBytes() }
      val modelo = ByteBuffer.allocateDirect(bytes.size).put(bytes)
      modelo.rewind()
      val opciones = FaceLandmarker.FaceLandmarkerOptions.builder()
        .setBaseOptions(BaseOptions.builder().setModelAssetBuffer(modelo).build())
        .setRunningMode(RunningMode.VIDEO)
        .setNumFaces(1)
        .build()
      detector = FaceLandmarker.createFromOptions(context, opciones)
    } catch (e: Throwable) {
      // por ejemplo, un procesador sin la librería de MediaPipe
      avisarFalla("No se pudo cargar el modelo", e)
    }
  }

  private fun enPantalla(): Boolean {
    val actividad = appContext.currentActivity as? LifecycleOwner ?: return false
    return actividad.lifecycle.currentState.isAtLeast(Lifecycle.State.STARTED)
  }

  private fun conectar() {
    ultimoIntento = SystemClock.elapsedRealtime()
    intentos++
    val futuro = ProcessCameraProvider.getInstance(context)
    futuro.addListener({
      val h = hilo
      val actividad = appContext.currentActivity as? LifecycleOwner
      if (h != null && actividad != null) {
        try {
          soltarCamara()
          val p = Preview.Builder().build()
          p.surfaceProvider = vistaPrevia.surfaceProvider
          val a = ImageAnalysis.Builder()
            .setBackpressureStrategy(ImageAnalysis.STRATEGY_KEEP_ONLY_LATEST)
            .setOutputImageFormat(ImageAnalysis.OUTPUT_IMAGE_FORMAT_RGBA_8888)
            .build()
          a.setAnalyzer(h) { cuadro -> analizar(cuadro) }
          camaras = futuro.get()
          previa = p
          analisis = a
          camaras?.bindToLifecycle(actividad, CameraSelector.DEFAULT_FRONT_CAMERA, p, a)
        } catch (e: Exception) {
          // puede estar ocupada un momento: el vigilante lo intenta de nuevo
          Log.w("DetectorOjos", "No se pudo abrir la cámara", e)
        }
      }
    }, ContextCompat.getMainExecutor(context))
  }

  private fun soltarCamara() {
    analisis?.clearAnalyzer()
    listOfNotNull(previa, analisis).forEach { camaras?.unbind(it) }
    previa = null
    analisis = null
  }

  private fun analizar(cuadro: ImageProxy) {
    ultimoCuadro = SystemClock.elapsedRealtime()
    intentos = 0
    try {
      val d = detector ?: return
      val imagen = enderezar(cuadro)
      // MediaPipe exige que el tiempo siempre aumente
      val marca = maxOf(ultimoCuadro, ultimaMarca + 1)
      ultimaMarca = marca
      val rostro = d.detectForVideo(BitmapImageBuilder(imagen).build(), marca)
        .faceLandmarks().firstOrNull()
      // en píxeles: entre 0 y 1 el alto y el ancho quedan en escalas distintas
      val puntos = rostro?.let { r ->
        OJOS.flatMap { i -> listOf(r[i].x() * imagen.width, r[i].y() * imagen.height) }
      }
      onPuntos(mapOf("segundos" to marca / 1000.0, "puntos" to puntos))
      fallas = 0
    } catch (e: Throwable) {
      Log.w("DetectorOjos", "No se pudo analizar el cuadro", e)
      fallas++
      if (fallas == MAX_FALLAS) avisarFalla("El detector no funciona en este teléfono")
    } finally {
      cuadro.close()
    }
  }

  // la cámara entrega la imagen acostada
  private fun enderezar(cuadro: ImageProxy): Bitmap {
    val original = cuadro.toBitmap()
    val giro = Matrix().apply { postRotate(cuadro.imageInfo.rotationDegrees.toFloat()) }
    return Bitmap.createBitmap(original, 0, 0, original.width, original.height, giro, true)
  }

  // la app vuelve a la cámara normal con los botones de simulación
  private fun avisarFalla(mensaje: String, e: Throwable? = null) {
    Log.e("DetectorOjos", mensaje, e)
    principal.post { onFalla(mapOf("mensaje" to mensaje)) }
  }
}
