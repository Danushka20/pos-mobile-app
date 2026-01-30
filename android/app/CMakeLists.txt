cmake_minimum_required(VERSION 3.22)

# Workaround for React Native 0.82.1 std::format incompatibility with NDK 26.1
# The issue: React Native headers use std::format which isn't available with NDK 26.1
# Solution: We'll use -fno-error=format flag and inject std::format definition

# Create header patch directory
set(RN_PATCH_DIR "${CMAKE_BINARY_DIR}/rn-patched-headers")
file(MAKE_DIRECTORY "${RN_PATCH_DIR}")
file(MAKE_DIRECTORY "${RN_PATCH_DIR}/react/renderer/core")

# Create a compatibility shim that provides std::format via folly
file(WRITE "${RN_PATCH_DIR}/react/renderer/core/graphicsConversions_wrapper.h" "
#pragma once

#include <folly/dynamic.h>
#include <folly/Format.h>
#include <string>

// Compatibility layer for std::format that delegates to folly::format
namespace std {
    template<typename... Args>
    inline folly::dynamic format(folly::StringPiece fmt, Args&&... args) {
        return folly::dynamic(folly::format(fmt, std::forward<Args>(args)...).str());
    }
}
")

# This will be included before the problematic header
include_directories(BEFORE SYSTEM "${RN_PATCH_DIR}")

# Tell CMake to use relaxed format checking - convert format errors to warnings
add_compile_options(-Wno-error=format)
add_compile_options(-fno-strict-aliasing)
