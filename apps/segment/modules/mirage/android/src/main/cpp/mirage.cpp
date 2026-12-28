#include <jni.h>

#include <mutex>
#include <string>
#include <vector>

#ifdef HAVE_CACTUS
#include "cactus.h"
#endif

namespace {

// Cactus may keep pointing into the weights after cactus_load, so they live here.
std::vector<unsigned char> g_weights;
std::mutex g_lock;

#ifndef HAVE_CACTUS
const char* kUnavailable = "Mirage needs an arm64-v8a device";
#endif

jstring fail(JNIEnv* env, const std::string& message) {
  return env->NewStringUTF((std::string("error:") + message).c_str());
}

}  // namespace

extern "C" JNIEXPORT jstring JNICALL
Java_com_risinghq_segment_mirage_MirageEngine_load(JNIEnv* env, jobject, jbyteArray weights) {
  std::lock_guard<std::mutex> guard(g_lock);

#ifdef HAVE_CACTUS
  jsize size = env->GetArrayLength(weights);
  g_weights.assign(size, 0);
  env->GetByteArrayRegion(weights, 0, size, reinterpret_cast<jbyte*>(g_weights.data()));

  if (cactus_load(g_weights.data(), g_weights.size()) < 0) {
    return fail(env, cactus_last_error());
  }

  return env->NewStringUTF("");
#else
  return fail(env, kUnavailable);
#endif
}

extern "C" JNIEXPORT jstring JNICALL
Java_com_risinghq_segment_mirage_MirageEngine_describe(JNIEnv* env, jobject, jbyteArray frame,
                                                       jint width, jint height, jint stride,
                                                       jboolean blueFirst, jstring options) {
  std::lock_guard<std::mutex> guard(g_lock);

#ifdef HAVE_CACTUS
  jsize size = env->GetArrayLength(frame);
  if (stride != 3 && stride != 4) {
    return fail(env, "stride must be 3 or 4");
  }
  if (size < width * height * stride) {
    return fail(env, "frame is smaller than width * height * stride");
  }

  std::vector<unsigned char> source(size);
  env->GetByteArrayRegion(frame, 0, size, reinterpret_cast<jbyte*>(source.data()));

  // The engine reads packed RGB. Camera frames arrive as RGBA or BGRA.
  std::vector<unsigned char> pixels(static_cast<size_t>(width) * height * 3);
  const int red = blueFirst ? 2 : 0;
  const int blue = 2 - red;
  for (size_t i = 0, o = 0; o < pixels.size(); i += stride, o += 3) {
    pixels[o] = source[i + red];
    pixels[o + 1] = source[i + 1];
    pixels[o + 2] = source[i + blue];
  }

  const char* json = env->GetStringUTFChars(options, nullptr);
  std::vector<char> out(16 * 1024 * 1024);
  int code = cactus_describe(pixels.data(), width, height, json, nullptr, nullptr, out.data(),
                             static_cast<int>(out.size()));
  env->ReleaseStringUTFChars(options, json);

  if (code < 0) {
    return fail(env, cactus_last_error());
  }

  return env->NewStringUTF(out.data());
#else
  return fail(env, kUnavailable);
#endif
}
