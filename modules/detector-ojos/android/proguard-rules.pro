# MediaPipe llama a estas clases desde código nativo: no se pueden renombrar ni borrar
-keep class com.google.mediapipe.** { *; }
-keep class com.google.common.flogger.** { *; }
-keepclassmembers class * extends com.google.protobuf.GeneratedMessageLite { <fields>; }
-dontwarn com.google.mediapipe.**
-dontwarn com.google.auto.value.**
-dontwarn javax.lang.model.**
