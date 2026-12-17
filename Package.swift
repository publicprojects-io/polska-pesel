// swift-tools-version:5.9
import PackageDescription

let package = Package(
    name: "polska-pesel-with-swift",
    platforms: [.macOS(.v10_15), .iOS(.v13), .tvOS(.v13), .watchOS(.v6)],
    products: [
        .library(name: "PublicProjectsPolskaPesel", targets: ["PublicProjectsPolskaPesel"]),
    ],
    targets: [
        .target(name: "PublicProjectsPolskaPesel", path: "implementations/swift/Sources/PublicProjectsPolskaPesel"),
        .testTarget(name: "PublicProjectsPolskaPeselTests", dependencies: ["PublicProjectsPolskaPesel"], path: "implementations/swift/Tests/PublicProjectsPolskaPeselTests"),
    ]
)
