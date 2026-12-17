cmake_minimum_required(VERSION 3.16)

project(polska_pesel
  VERSION 0.1.1
  DESCRIPTION "Validate the National Identification Number (PESEL) of Poland"
  HOMEPAGE_URL "https://github.com/publicprojects-io/polska-pesel/tree/main/implementations/cpp"
  LANGUAGES CXX)

include(GNUInstallDirs)

# The header-only library: link publicprojects::polska_pesel to get the include path and C++17.
add_library(polska_pesel INTERFACE)
add_library(publicprojects::polska_pesel ALIAS polska_pesel)
target_include_directories(polska_pesel INTERFACE
  $<BUILD_INTERFACE:${CMAKE_CURRENT_SOURCE_DIR}/include>
  $<INSTALL_INTERFACE:${CMAKE_INSTALL_INCLUDEDIR}>)
target_compile_features(polska_pesel INTERFACE cxx_std_17)

# cmake --install puts the header and a package configuration in place, so that
# find_package(polska_pesel CONFIG REQUIRED) provides publicprojects::polska_pesel.
install(TARGETS polska_pesel EXPORT polska_pesel-targets)
install(DIRECTORY include/ DESTINATION ${CMAKE_INSTALL_INCLUDEDIR})
install(EXPORT polska_pesel-targets
  FILE polska_peselConfig.cmake
  NAMESPACE publicprojects::
  DESTINATION ${CMAKE_INSTALL_LIBDIR}/cmake/polska_pesel)

# The tests build only when this is the top-level project, not when it is fetched by another.
if(CMAKE_SOURCE_DIR STREQUAL CMAKE_CURRENT_SOURCE_DIR)
  option(BUILD_TESTING "Build the tests" ON)
  if(BUILD_TESTING)
    enable_testing()
    add_executable(test_polska_pesel tests/test_polska_pesel.cpp tests/second_unit.cpp)
    target_link_libraries(test_polska_pesel PRIVATE publicprojects::polska_pesel)
    set_target_properties(test_polska_pesel PROPERTIES CXX_EXTENSIONS OFF)
    if(MSVC)
      target_compile_options(test_polska_pesel PRIVATE /W4 /WX /utf-8)
    else()
      target_compile_options(test_polska_pesel PRIVATE -Wall -Wextra -Wpedantic -Werror -Wconversion -Wsign-conversion -Wshadow)
    endif()
    add_test(NAME test_polska_pesel COMMAND test_polska_pesel)
  endif()
endif()
