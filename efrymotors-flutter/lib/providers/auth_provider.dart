import 'package:flutter/foundation.dart';
import 'package:http/http.dart' as http;
import 'dart:convert';

import 'package:firebase_auth/firebase_auth.dart';
import 'package:firebase_database/firebase_database.dart';
import 'dart:async';
import '../models/user_model.dart';
import '../services/data_service.dart';

class AuthProvider with ChangeNotifier {
  UserModel? _user;
  bool _isLoading = false;
  String _latestRtdbResponse = 'Not called';
  
  UserModel? get user => _user;
  bool get isAuthenticated => _user != null;
  bool get isLoading => _isLoading;
  String get latestRtdbResponse => _latestRtdbResponse;

  final DataService _dataService = DataService();
  
  final FirebaseAuth _auth = FirebaseAuth.instance;
  StreamSubscription<DatabaseEvent>? _userRoleSubscription;
  
  // Cloudflare Worker URL is now used directly in AuthScreen

  AuthProvider() {
    _auth.authStateChanges().listen(_onAuthStateChanged);
  }

  @override
  void dispose() {
    _userRoleSubscription?.cancel();
    super.dispose();
  }

  Future<void> _onAuthStateChanged(User? firebaseUser) async {
    _userRoleSubscription?.cancel();
    _userRoleSubscription = null;

    if (firebaseUser == null) {
      _user = null;
    } else {
      // Map Firebase User to our UserModel
      // We extract phone from email: 70712345@efrymotors.com -> 70712345
      String phone = firebaseUser.email?.split('@').first ?? '';
      // We evaluate VIP status through custom claims initially
      bool isVip = false;
      try {
        final idTokenResult = await firebaseUser.getIdTokenResult();
        isVip = idTokenResult.claims?['vip'] == true || idTokenResult.claims?['role'] == 'vip';
      } catch (e) {
        print('Error fetch claims: $e');
      }

      try {
        final token = await firebaseUser.getIdToken();
        final urls = [
          Uri.parse('https://motorepuestosapp-52409-default-rtdb.firebaseio.com/users/${firebaseUser.uid}.json?auth=$token'),
          if (phone.isNotEmpty) Uri.parse('https://motorepuestosapp-52409-default-rtdb.firebaseio.com/users/$phone.json?auth=$token')
        ];
        
        _latestRtdbResponse = ''; // Reset
        for (var url in urls) {
          final response = await http.get(url);
          _latestRtdbResponse += 'INIT ${url.path}: ${response.statusCode} - ${response.body}\n';
          if (response.statusCode == 200 && response.body != 'null') {
             final data = json.decode(response.body);
             if (data is Map && (data['isVip'] == true || (data['role'] != null && data['role'].toString().trim().toLowerCase() == 'vip') || (data['tipo'] != null && data['tipo'].toString().trim().toLowerCase() == 'vip'))) {
                 isVip = true;
                 break;
             }
          }
        }
      } catch (e) {
        print('Error fetching initial RTDB role: $e');
      }

      _user = UserModel(
        id: firebaseUser.uid,
        name: firebaseUser.displayName ?? "Usuario",
        phone: phone,
        email: firebaseUser.email ?? "",
        isVip: isVip,
      );

      // We should ideally listen to both, but since it's a stream, it's safer to use the one that works 
      // or just listen to both and combine their effects.
      void onRtdbEvent(DatabaseEvent event) {
        if (event.snapshot.value != null) {
          try {
            final data = Map<String, dynamic>.from(event.snapshot.value as Map);
            bool dbIsVip = false;
            if (data['isVip'] == true || 
                (data['role'] != null && data['role'].toString().trim().toLowerCase() == 'vip') || 
                (data['tipo'] != null && data['tipo'].toString().trim().toLowerCase() == 'vip')) {
              dbIsVip = true;
            }

            // Realtime listener should be the absolute source of truth if it triggers
            if (_user != null && _user!.isVip != dbIsVip) {
              _user = UserModel(
                id: _user!.id,
                name: _user!.name,
                phone: _user!.phone,
                email: _user!.email,
                isVip: dbIsVip,
              );
              notifyListeners();
            }
          } catch (e) {
             print('Error parsing RTDB user data: $e');
          }
        }
      }

      _userRoleSubscription = FirebaseDatabase.instance.ref('users/${firebaseUser.uid}').onValue.listen(onRtdbEvent);
      
      // Also attach a listener to the phone-based node if it exists
      if (phone.isNotEmpty) {
         FirebaseDatabase.instance.ref('users/$phone').onValue.listen(onRtdbEvent).onError((e) => print("Ignore phone rtdb error"));
      }
    }
    notifyListeners();
  }

  /// Manually reloads the user's role and custom claims from Firebase Auth.
  /// (The RTDB is now listened to in real-time).
  Future<void> reloadUserRole() async {
    final firebaseUser = _auth.currentUser;
    if (firebaseUser != null && _user != null) {
      bool claimsIsVip = false;
      try {
        final idTokenResult = await firebaseUser.getIdTokenResult(true); 
        claimsIsVip = idTokenResult.claims?['vip'] == true || idTokenResult.claims?['role'] == 'vip';
      } catch (e) { print('Error fetch claims VIP: $e'); }
      
      bool dbIsVip = false;
      try {
        final token = await firebaseUser.getIdToken();
        final urls = [
          Uri.parse('https://motorepuestosapp-52409-default-rtdb.firebaseio.com/users/${firebaseUser.uid}.json?auth=$token'),
          if (_user!.phone.isNotEmpty) Uri.parse('https://motorepuestosapp-52409-default-rtdb.firebaseio.com/users/${_user!.phone}.json?auth=$token')
        ];
        
        _latestRtdbResponse = '';
        bool wasFetchSuccessful = false;
        for (var url in urls) {
           final response = await http.get(url);
           _latestRtdbResponse += 'RELOAD ${response.statusCode} - ${response.body}\n';
           if (response.statusCode == 200 && response.body != 'null') {
              wasFetchSuccessful = true;
              final data = json.decode(response.body);
              if (data is Map && (data['isVip'] == true || (data['role'] != null && data['role'].toString().trim().toLowerCase() == 'vip') || (data['tipo'] != null && data['tipo'].toString().trim().toLowerCase() == 'vip'))) {
                  dbIsVip = true;
              }
              break;
           }
        }
        
        if (wasFetchSuccessful && _user?.isVip != dbIsVip) {
            _user = UserModel(
              id: _user!.id,
              name: _user!.name,
              phone: _user!.phone,
              email: _user!.email,
              isVip: dbIsVip,
            );
            notifyListeners();
        }
      } catch (e) {
        print('Error fetch RTDB VIP manually: $e');
      }
    }
  }

  // Login using Firebase Auth (Phone -> Fake Email)
  Future<bool> login(String phone, String password) async {
    _isLoading = true;
    notifyListeners();

    try {
      String email = "$phone@efrymotors.com";
      print("Attempting Firebase login with: $email");

      await _auth.signInWithEmailAndPassword(email: email, password: password);
      // _onAuthStateChanged will update the user and notify listeners
      
      _isLoading = false;
      notifyListeners();
      return true;
    } on FirebaseAuthException catch (e) {
      print("Firebase Login Error: ${e.code} - ${e.message}");
      _isLoading = false;
      notifyListeners();
      return false;
    } catch (e) {
      print("Login Error: $e");
      _isLoading = false;
      notifyListeners();
      return false;
    }
  }

  // Register: The web app sends a request. We now rely on the UI (AuthScreen) 
  // to make the Cloudflare Worker request, so this provider method just approves the local flow transition.
  Future<bool> register(String name, String phone, String password) async {
    _isLoading = true;
    notifyListeners();
    try {
      String email = "$phone@efrymotors.com";
      bool emailEnUso = false;
      try {
        // Para sobrepasar la protección de enumeración de cuentas de Firebase, 
        // intentamos crear el usuario. Si se crea, lo borramos al instante.
        UserCredential cred = await _auth.createUserWithEmailAndPassword(email: email, password: "TEMP_PASSWORD_1234!");
        await cred.user?.delete();
        emailEnUso = false;
      } on FirebaseAuthException catch (e) {
        if (e.code == 'email-already-in-use') {
           emailEnUso = true;
        }
      }
      
      if (emailEnUso) {
        print("El celular $phone ya está registrado.");
        _isLoading = false;
        notifyListeners();
        return false;
      }
    } catch (e) {
      print("Error al verificar número: $e");
    }
    
    _isLoading = false;
    notifyListeners();
    return true;
  }

  Future<bool> resetPasswordRequest(String phone, String newPassword) async {
    // API Call is now managed by auth_screen.dart (Cloudflare Worker)
    return true;
  }

  Future<void> logout() async {
    await _auth.signOut();
    // _onAuthStateChanged handles nulling _user
  }

  void manualLogin(UserModel newUser) {
    _user = newUser;
    notifyListeners();
  }
}

