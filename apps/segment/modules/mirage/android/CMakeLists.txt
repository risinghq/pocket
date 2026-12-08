cmake_minimum_required(VERSION 3.22)
project(segmentmirage CXX)

add_library(segmentmirage SHARED src/main/cpp/mirage.cpp)
target_include_directories(segmentmirage PRIVATE cactus/include)
target_link_libraries(segmentmirage log android)

# Cactus ships a static library for arm64 only. Other ABIs (the x86_64 emulator)
# build a stub that reports the engine as unavailable.
if(ANDROID_ABI STREQUAL "arm64-v8a")
  target_compile_definitions(segmentmirage PRIVATE HAVE_CACTUS=1)
  target_link_libraries(segmentmirage
    ${CMAKE_CURRENT_SOURCE_DIR}/cactus/lib/arm64-v8a/libcactus.a)
endif()
