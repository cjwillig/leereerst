# iPad app proof of concept

This SwiftUI target tests Apple's Family Controls APIs: request child authorization, select apps, apply an app shield, and remove that shield.

## Build

Open `LeerEerst/LeerEerst.xcodeproj` on a Mac with Xcode, choose the `LeerEerst` app target, and run it on an iPad or iOS Simulator. The GitHub Actions workflow builds the app for the Simulator without signing.

To run on a physical iPad, configure signing in Xcode and obtain Apple's Family Controls entitlement for the app's bundle identifier, `nl.cjwillig.leereerst`.

This is not yet a child-resistant parental-control app. It has no quiz-based release, parent authentication for removing a shield, or Device Activity monitoring.
