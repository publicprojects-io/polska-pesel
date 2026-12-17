# An alternative to the Makefile:
#   cmake -S . -B build/cmake && cmake --build build/cmake && ctest --test-dir build/cmake
cmake_minimum_required(VERSION 3.16)
project(polska_pesel LANGUAGES C)

set(CMAKE_C_STANDARD 11)
set(CMAKE_C_STANDARD_REQUIRED ON)
set(CMAKE_C_EXTENSIONS OFF)

add_library(polska_pesel STATIC src/polska_pesel.c)
target_include_directories(polska_pesel PUBLIC ${CMAKE_CURRENT_SOURCE_DIR}/include)
if(NOT MSVC)
  target_compile_options(polska_pesel PRIVATE -Wall -Wextra -Wpedantic -Werror -Wconversion -Wsign-conversion)
endif()

include(CTest)
if(BUILD_TESTING)
  add_executable(test_polska_pesel tests/test_polska_pesel.c)
  target_link_libraries(test_polska_pesel PRIVATE polska_pesel)
  if(NOT MSVC)
    target_compile_options(test_polska_pesel PRIVATE -Wall -Wextra -Wpedantic -Werror -Wconversion -Wsign-conversion)
  endif()
  add_test(NAME test_polska_pesel COMMAND test_polska_pesel)
endif()
