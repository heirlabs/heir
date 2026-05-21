# ============================================
# HEIR ANDROID APP - PROGUARD RULES
# ============================================
# Production-ready ProGuard/R8 configuration
# ============================================

# General Android optimizations
-optimizationpasses 5
-dontusemixedcaseclassnames
-verbose
-optimizations !code/simplification/arithmetic,!code/simplification/cast,!field/*,!class/merging/*

# Keep source file names and line numbers for crash reports
-keepattributes SourceFile,LineNumberTable
-renamesourcefileattribute SourceFile

# ============================================
# RETROFIT & OKHTTP
# ============================================

# Retrofit does reflection on generic parameters
-keepattributes Signature

# Retain service method parameters
-keepclassmembers,allowobfuscation interface * {
    @retrofit2.http.* <methods>;
}

# Ignore annotation used for build tooling
-dontwarn org.codehaus.mojo.animal_sniffer.IgnoreJRERequirement

# Ignore JSR 305 annotations for embedding nullability info
-dontwarn javax.annotation.**

# Guarded by a NoClassDefFoundError try/catch and only used when on the classpath
-dontwarn kotlin.Unit

# Top-level functions that can only be used by Kotlin
-dontwarn retrofit2.KotlinExtensions
-dontwarn retrofit2.KotlinExtensions$*

# With R8 full mode, it sees no subtypes of Retrofit interfaces since they are created with
# a Proxy and). Hence R8 decides to remove methods from interface
-if interface * { @retrofit2.http.* <methods>; }
-keep,allowobfuscation interface <1>

# Keep inherited services
-if interface * { @retrofit2.http.* <methods>; }
-keep,allowobfuscation interface * extends <1>

# Keep generic signature of Call, Response (R8 full mode strips signatures from non-kept items)
-keep,allowobfuscation,allowshrinking interface retrofit2.Call
-keep,allowobfuscation,allowshrinking class retrofit2.Response

# OkHttp platform used only on JVM and when Conscrypt and other security providers are available
-dontwarn okhttp3.internal.platform.**
-dontwarn org.conscrypt.**
-dontwarn org.bouncycastle.**
-dontwarn org.openjsse.**

# ============================================
# KOTLINX SERIALIZATION
# ============================================

-keepattributes *Annotation*, InnerClasses
-dontnote kotlinx.serialization.AnnotationsKt

# Keep serializers
-keepclassmembers class kotlinx.serialization.json.** {
    *** Companion;
}
-keepclasseswithmembers class kotlinx.serialization.json.** {
    kotlinx.serialization.KSerializer serializer(...);
}

# Keep `Companion` object fields of serializable classes
-if @kotlinx.serialization.Serializable class **
-keepclassmembers class <1> {
    static <1>$Companion Companion;
}

# Keep `serializer()` on companion objects
-if @kotlinx.serialization.Serializable class ** {
    static **$* *;
}
-keepclassmembers class <2>$<3> {
    kotlinx.serialization.KSerializer serializer(...);
}

# Keep `INSTANCE.serializer()` of serializable objects
-if @kotlinx.serialization.Serializable class ** {
    public static ** INSTANCE;
}
-keepclassmembers class <1> {
    public static <1> INSTANCE;
    kotlinx.serialization.KSerializer serializer(...);
}

# @Serializable and @Polymorphic are used at runtime for polymorphic serialization
-keepattributes RuntimeVisibleAnnotations,AnnotationDefault

# ============================================
# DATA CLASSES & API MODELS
# ============================================

# Keep all data classes used with serialization
-keep class es.heir.app.data.** { *; }
-keep class es.heir.app.api.** { *; }

# Keep enum values
-keepclassmembers enum * {
    public static **[] values();
    public static ** valueOf(java.lang.String);
}

# ============================================
# GLANCE (WIDGETS)
# ============================================

-keep class androidx.glance.** { *; }
-keep class es.heir.app.widget.** { *; }

# ============================================
# COMPOSE
# ============================================

# Keep compose runtime
-keep class androidx.compose.runtime.** { *; }

# ============================================
# SECURITY / CRYPTO
# ============================================

# EncryptedSharedPreferences
-keep class androidx.security.crypto.** { *; }
-keep class com.google.crypto.tink.** { *; }

# Google API client (used by Tink but not needed at runtime)
-dontwarn com.google.api.client.**
-dontwarn com.google.errorprone.annotations.**
-dontwarn org.joda.time.**
-dontwarn javax.annotation.**

# ============================================
# COIL (IMAGE LOADING)
# ============================================

-dontwarn coil.**

# ============================================
# KOTLIN COROUTINES
# ============================================

# ServiceLoader support
-keepnames class kotlinx.coroutines.internal.MainDispatcherFactory {}
-keepnames class kotlinx.coroutines.CoroutineExceptionHandler {}

# Most of volatile fields are updated with AFU and should not be mangled
-keepclassmembers class kotlinx.coroutines.** {
    volatile <fields>;
}

# Same for flow internals
-keepclassmembers class kotlinx.coroutines.flow.** {
    volatile <fields>;
}

# ============================================
# MISC
# ============================================

# Keep the application class
-keep class es.heir.app.HeirApplication { *; }

# Keep activities
-keep class es.heir.app.MainActivity { *; }

# Keep parcelable classes
-keepclassmembers class * implements android.os.Parcelable {
    public static final ** CREATOR;
}

# R8 compatibility for missing classes
-dontwarn java.lang.invoke.StringConcatFactory
