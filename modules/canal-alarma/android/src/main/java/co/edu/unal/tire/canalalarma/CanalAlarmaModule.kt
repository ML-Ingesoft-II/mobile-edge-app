package co.edu.unal.tire.canalalarma

import android.content.Context
import android.media.AudioAttributes
import android.media.AudioManager
import android.media.MediaPlayer
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import kotlin.math.ceil

// Reproduce la alarma por el canal de alarma de Android, como un despertador (HU-15).
// expo-audio solo usa el canal multimedia, por eso hace falta este módulo.
class CanalAlarmaModule : Module() {
  private var reproductor: MediaPlayer? = null
  private var volumenAnterior = -1 // el que tenía el conductor; -1 si no se cambió
  private var volumenPuesto = -1

  override fun definition() = ModuleDefinition {
    Name("CanalAlarma")

    // Devuelve true si quedó sonando
    Function("sonar") { recurso: String -> sonar(recurso) }

    // Parte del volumen máximo, de 0 a 1. Solo sube, nunca baja.
    Function("subirVolumen") { minimo: Double -> subirVolumen(minimo) }

    Function("detener") { detener() }

    // si se cierra la app no queda sonando
    OnActivityDestroys { detener() }
    OnDestroy { detener() }
  }

  private val contexto: Context?
    get() = appContext.reactContext

  private val audio: AudioManager?
    get() = contexto?.getSystemService(Context.AUDIO_SERVICE) as? AudioManager

  @Synchronized
  private fun sonar(recurso: String): Boolean {
    detener()
    val c = contexto ?: return false
    val sesion = audio?.generateAudioSessionId() ?: return false
    val id = c.resources.getIdentifier(recurso, "raw", c.packageName)
    if (id == 0) return false
    val atributos = AudioAttributes.Builder()
      .setUsage(AudioAttributes.USAGE_ALARM)
      .setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION)
      .build()
    val nuevo = MediaPlayer.create(c, id, atributos, sesion) ?: return false
    reproductor = nuevo
    try {
      nuevo.isLooping = true
      nuevo.start()
      if (nuevo.isPlaying) return true
    } catch (e: IllegalStateException) {
      // no arrancó: la app usa el sonido normal
    }
    detener()
    return false
  }

  @Synchronized
  private fun subirVolumen(minimo: Double) {
    val a = audio ?: return
    val canal = AudioManager.STREAM_ALARM
    val actual = a.getStreamVolume(canal)
    val deseado = ceil(a.getStreamMaxVolume(canal) * minimo).toInt()
    if (actual >= deseado) return
    try {
      a.setStreamVolume(canal, deseado, 0)
      if (volumenAnterior < 0) volumenAnterior = actual
      volumenPuesto = a.getStreamVolume(canal)
    } catch (e: SecurityException) {
      // No molestar puede impedir el cambio: la alarma sigue con el volumen que tenga
    }
  }

  @Synchronized
  private fun detener() {
    reproductor?.release()
    reproductor = null
    val a = audio
    // Se devuelve el volumen, salvo que el conductor lo haya movido durante la alarma
    if (a != null && volumenAnterior >= 0 && a.getStreamVolume(AudioManager.STREAM_ALARM) == volumenPuesto) {
      try {
        a.setStreamVolume(AudioManager.STREAM_ALARM, volumenAnterior, 0)
      } catch (e: SecurityException) {
        // queda el volumen que puso la alarma
      }
    }
    volumenAnterior = -1
    volumenPuesto = -1
  }
}
