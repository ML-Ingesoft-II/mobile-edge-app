package co.edu.unal.tire.detectorojos

import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

// Cámara frontal que entrega los puntos de los ojos (HU-12 y HU-13).
// Decidir si hay un microsueño se hace en src/deteccion.
class DetectorOjosModule : Module() {
  override fun definition() = ModuleDefinition {
    Name("DetectorOjos")

    View(VistaOjos::class) {
      Events("onPuntos", "onFalla")
      OnViewDestroys { vista: VistaOjos -> vista.detener() }
    }
  }
}
