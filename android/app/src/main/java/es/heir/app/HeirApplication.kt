package es.heir.app

import android.app.Application

/**
 * Main Application class for Heir Android app.
 * Initializes core dependencies and services.
 */
class HeirApplication : Application() {
    
    // Lazy singleton for API client
    val heirApi: HeirApiClient by lazy {
        HeirApiClient(applicationContext)
    }
    
    override fun onCreate() {
        super.onCreate()
        instance = this
    }
    
    companion object {
        lateinit var instance: HeirApplication
            private set
    }
}

