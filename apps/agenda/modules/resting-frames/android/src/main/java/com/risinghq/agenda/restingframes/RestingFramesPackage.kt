package com.risinghq.agenda.restingframes

import android.content.Context
import android.os.Build
import com.facebook.react.bridge.ReactContext
import com.facebook.react.modules.core.ReactChoreographer
import expo.modules.core.interfaces.Package
import expo.modules.core.interfaces.ReactNativeHostHandler

/** Puts [RestingFrames] in place before React Native takes a clock of its own. */
class RestingFramesPackage : Package {
  override fun createReactNativeHostHandlers(context: Context): List<ReactNativeHostHandler> {
    // Older versions of Android do not list the windows of an app, so a sheet could move unseen.
    if (Build.VERSION.SDK_INT < Build.VERSION_CODES.Q) return emptyList()

    return listOf(object : ReactNativeHostHandler {
      override fun onWillCreateReactInstance(useDeveloperSupport: Boolean) {
        ReactChoreographer.initialize(RestingFrames)
      }

      override fun onDidCreateReactInstance(useDeveloperSupport: Boolean, reactContext: ReactContext) {
        RestingFrames.follow(reactContext)
      }
    })
  }
}
