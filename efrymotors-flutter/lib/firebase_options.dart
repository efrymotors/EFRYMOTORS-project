// File generated manually based on web project credentials
import 'package:firebase_core/firebase_core.dart' show FirebaseOptions;
import 'package:flutter/foundation.dart' show defaultTargetPlatform, kIsWeb, TargetPlatform;

class DefaultFirebaseOptions {
  static FirebaseOptions get currentPlatform {
    if (kIsWeb) {
      return web;
    }
    switch (defaultTargetPlatform) {
      case TargetPlatform.android:
        return android;
      case TargetPlatform.iOS:
        throw UnsupportedError(
          'DefaultFirebaseOptions have not been configured for ios - '
          'you can reconfigure this by running the FlutterFire CLI again.',
        );
      case TargetPlatform.macOS:
        throw UnsupportedError(
          'DefaultFirebaseOptions have not been configured for macos - '
          'you can reconfigure this by running the FlutterFire CLI again.',
        );
      case TargetPlatform.windows:
        throw UnsupportedError(
          'DefaultFirebaseOptions have not been configured for windows - '
          'you can reconfigure this by running the FlutterFire CLI again.',
        );
      case TargetPlatform.linux:
        throw UnsupportedError(
          'DefaultFirebaseOptions have not been configured for linux - '
          'you can reconfigure this by running the FlutterFire CLI again.',
        );
      default:
        throw UnsupportedError(
          'DefaultFirebaseOptions are not supported for this platform.',
        );
    }
  }

  static const FirebaseOptions web = FirebaseOptions(
    apiKey: 'AIzaSyDN35gome0n17ViTgJu_2rzT9g0FLm7dew',
    appId: '1:61762404642:web:ca765fee746a2c50e7257b',
    messagingSenderId: '61762404642',
    projectId: 'motorepuestosapp-52409',
    authDomain: 'motorepuestosapp-52409.firebaseapp.com',
    storageBucket: 'motorepuestosapp-52409.firebasestorage.app',
  );

  static const FirebaseOptions android = FirebaseOptions(
    apiKey: 'AIzaSyDN35gome0n17ViTgJu_2rzT9g0FLm7dew',
    appId: '1:61762404642:web:ca765fee746a2c50e7257b', // Using Web App ID as fallback
    messagingSenderId: '61762404642',
    projectId: 'motorepuestosapp-52409',
    storageBucket: 'motorepuestosapp-52409.firebasestorage.app',
  );
}
