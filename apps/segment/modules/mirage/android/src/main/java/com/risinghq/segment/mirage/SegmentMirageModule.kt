package com.risinghq.segment.mirage

import expo.modules.kotlin.exception.CodedException
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

class SegmentMirageModule : Module() {
  override fun definition() = ModuleDefinition {
    Name("SegmentMirage")

    AsyncFunction("load") { path: String, sha256: String ->
      check(MirageEngine.loadFile(path, sha256))
    }

    AsyncFunction("describe") { rgb: ByteArray, width: Int, height: Int, options: String ->
      check(MirageEngine.describe(rgb, width, height, options))
    }
  }

  private fun check(result: String): String {
    if (result.startsWith("error:")) {
      throw CodedException("ERR_MIRAGE", result.substring(6), null)
    }

    return result
  }
}
