import 'dart:math';
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:provider/provider.dart';
import 'package:google_fonts/google_fonts.dart';
import 'package:url_launcher/url_launcher.dart';
import '../providers/auth_provider.dart';
import '../models/user_model.dart';
import 'package:http/http.dart' as http;

class AuthScreen extends StatefulWidget {
  const AuthScreen({super.key});

  @override
  State<AuthScreen> createState() => _AuthScreenState();
}

class _AuthScreenState extends State<AuthScreen> {
  // 'login', 'signup_form', 'signup_verification', 'forgot_password_form', 'forgot_password_verification', 'forgot_password_pending'
  String _mode = 'login';
  // step for forgot password flow
  String _forgotPasswordStep = 'form'; // form, verification, pending
  
  // Controllers
  final _phoneController = TextEditingController();
  final _passwordController = TextEditingController();
  final _nameController = TextEditingController();
  
  bool _obscurePassword = true;
  String _activationToken = '';
  String _resetToken = '';
  String _registeredPhone = '';
  
  // Constants
  // Phone number is now managed by Cloudflare Worker (BUSINESS_PHONE) 
  // TODO: Reemplaza esto con la URL de tu Worker de Cloudflare
  static const String _backendUrl = "https://registro.efrymotors.workers.dev"; 

  void _switchMode(String mode) {
    setState(() {
      _mode = mode;
      _passwordController.clear();
      // Keep phone if switching back and forth for better UX
      if (mode.startsWith('forgot_password')) {
         _forgotPasswordStep = 'form';
      }
    });
  }

  Future<void> _handleLogin() async {
    final phone = _phoneController.text.trim();
    final password = _passwordController.text.trim();
    
    if (phone.length < 8) {
      ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text('Ingresa un número válido (8 dígitos)')));
      return;
    }
    if (password.length < 6) {
      ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text('La contraseña debe tener al menos 6 caracteres')));
      return;
    }

    final success = await Provider.of<AuthProvider>(context, listen: false).login(phone, password);
    
    if (success && mounted) {
      Navigator.of(context).pop();
    } else {
      if (mounted) {
         ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text('Error al iniciar sesión. Verifica tus datos.')));
      }
    }
  }

  void _handleSignupFormSubmit() {
    final name = _nameController.text.trim();
    final phone = _phoneController.text.trim();
    final password = _passwordController.text.trim();

    if (phone.length < 8 || name.isEmpty || password.length < 6) {
       ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text('Verifica tus datos (la contraseña debe tener mínimo 6 caracteres)')));
       return;
    }

    // Register via API
    _registerUser(name, phone, password);
  }

  Future<void> _registerUser(String name, String phone, String password) async {
    final success = await Provider.of<AuthProvider>(context, listen: false).register(name, phone, password);
    
    if (success && mounted) {
       final token = "SEC-${Random().nextInt(900000) + 100000}";
       setState(() {
         _activationToken = token;
         _registeredPhone = phone;
       });

       // Send to Google Script IMMEDIATELY
       try {
         if (mounted) ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text("Registrando solicitud...")));
         await http.post(
            Uri.parse(_backendUrl),
            body: {
              'phone': phone,
              'name': name,
              'password': password,
              'security_code': token
            }
         );
       } catch (e) {
         debugPrint("Error sending to script: $e");
       }

       setState(() {
         _mode = 'signup_verification';
       });
       if (mounted) ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text('Cuenta registrada. Por favor verifica tu número.')));
    } else {
      if (mounted) {
        // Fallback or show error
        ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text('Este número ya está registrado. Por favor, inicia sesión.')));
      }
    }
  }

  Future<void> _handleWhatsAppVerification() async {
    // API call removed from here. Data is sent in _registerUser.
    
    final message = "$_activationToken";
    // Redirect via Worker
    final url = Uri.parse("$_backendUrl/whatsapp?text=${Uri.encodeComponent(message)}");
    
    if (await canLaunchUrl(url)) {
      await launchUrl(url, mode: LaunchMode.externalApplication);
      
      // Simulate flow completion after returning
      if (mounted) {
         await Future.delayed(const Duration(seconds: 1));
         ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text("Solicitud enviada. Tu cuenta se activará pronto.")));
         _switchMode('login');
      }
    } else {
       if (mounted) ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text("No se pudo abrir WhatsApp")));
    }
  }

  // --- FORGOT PASSWORD HANDLERS ---

  Future<void> _handleForgotPasswordSubmit() async {
    final phone = _phoneController.text.trim();
    final password = _passwordController.text.trim();

    if (phone.length < 8) {
      ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text('Ingresa un número válido (8 dígitos)')));
      return;
    }
    if (password.length < 6) {
      ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text('La nueva contraseña debe tener al menos 6 caracteres')));
      return;
    }

    // Generate Token and Send Request
    final token = "SEC-${Random().nextInt(900000) + 100000}";
    setState(() {
      _resetToken = token;
    });

    try {
      if (mounted) ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text("Procesando solicitud...")));

      await http.post(
          Uri.parse(_backendUrl),
          body: {
            'action': 'reset_password_request',
            'phone': phone,
            'new_password': password,
            'security_code': token
          }
      );
    } catch (e) {
      debugPrint("Error sending to script: $e");
    }

    setState(() {
      _forgotPasswordStep = 'verification';
    });
  }

  Future<void> _handleResetWhatsApp() async {
    final phone = _phoneController.text.trim();
    // API Call removed from here. Data is sent in _handleForgotPasswordSubmit.

    // Open WhatsApp via Worker Redirect
    final message = "$_resetToken";
    final url = Uri.parse("$_backendUrl/whatsapp?text=${Uri.encodeComponent(message)}");
    
    if (await canLaunchUrl(url)) {
      await launchUrl(url, mode: LaunchMode.externalApplication);
      if (mounted) {
         setState(() {
            _forgotPasswordStep = 'pending';
         });
      }
    } else {
       if (mounted) ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text("No se pudo abrir WhatsApp")));
    }
  }

  Future<void> _handleResetConfirm() async {
    final phone = _phoneController.text.trim();
    final password = _passwordController.text.trim();

    final success = await Provider.of<AuthProvider>(context, listen: false).resetPasswordRequest(phone, password);

    if (success && mounted) {
      setState(() {
        _forgotPasswordStep = 'pending';
      });
    } else {
      if (mounted) {
         ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text("Error al procesar solicitud. Intenta nuevamente.")));
      }
    }
  }

  @override
  Widget build(BuildContext context) {
    final auth = Provider.of<AuthProvider>(context);
    final primaryColor = const Color(0xFF005A4E);

    return Scaffold(
      backgroundColor: Colors.white,
      appBar: AppBar(
        backgroundColor: primaryColor,
        foregroundColor: Colors.white,
        elevation: 0,
        leading: IconButton(
          icon: const Icon(Icons.close),
          onPressed: () => Navigator.of(context).pop(),
        ),
      ),
      body: SafeArea(
        top: false,
        child: SingleChildScrollView(
          child: Column(
            children: [
              // Header
              Container(
                width: double.infinity,
                padding: const EdgeInsets.only(bottom: 32, left: 24, right: 24, top: 0),
                decoration: BoxDecoration(
                  color: primaryColor,
                  borderRadius: const BorderRadius.only(
                    bottomLeft: Radius.circular(30),
                    bottomRight: Radius.circular(30),
                  ),
                ),
                child: Column(
                  children: [
                     Container(
                       padding: const EdgeInsets.all(12),
                       decoration: BoxDecoration(
                         color: Colors.white.withOpacity(0.1),
                         shape: BoxShape.circle,
                       ),
                       child: Icon(
                         _mode == 'login' ? Icons.person : Icons.person_add,
                         size: 40,
                         color: Colors.white,
                       ),
                     ),
                     const SizedBox(height: 16),
                     Text(
                       _mode == 'login' 
                         ? 'Iniciar Sesión' 
                         : (_mode == 'signup_form' ? 'Crear Cuenta' : (_mode == 'forgot_password' ? 'Cambiar Contraseña' : 'Verificación')),
                       style: GoogleFonts.inter(
                         fontSize: 24, 
                         fontWeight: FontWeight.bold, 
                         color: Colors.white
                       ),
                     ),
                     const SizedBox(height: 8),
                     Text(
                       _mode == 'login'
                         ? 'Accede con tu celular y contraseña'
                         : (_mode == 'forgot_password' ? 'Solicita una nueva contraseña' : 'Únete para gestionar tus pedidos'),
                       style: TextStyle(color: Colors.white.withOpacity(0.8)),
                     )
                  ],
                ),
              ),
  
              Padding(
                padding: const EdgeInsets.all(24.0),
                child: _mode == 'login' 
                  ? _buildLoginForm(auth) 
                  : (_mode == 'signup_form' 
                      ? _buildSignupForm(auth) 
                      : (_mode == 'forgot_password' ? _buildForgotPassword(auth) : _buildVerificationStep())),
              ),
            ],
          ),
        ),
      ),
    );
  }

  Widget _buildLoginForm(AuthProvider auth) {
    return Column(
      children: [
        _buildPhoneInput(),
        const SizedBox(height: 16),
        _buildPasswordInput(),
        const SizedBox(height: 8),
        Row(
          mainAxisAlignment: MainAxisAlignment.end,
          children: [
            GestureDetector(
              onTap: () => _switchMode('forgot_password'),
              child: const Text("¿Olvidaste tu contraseña?", style: TextStyle(color: Color(0xFF005A4E), fontWeight: FontWeight.bold, fontSize: 12)),
            )
          ],
        ),
        const SizedBox(height: 32),
        SizedBox(
          width: double.infinity,
          height: 50,
          child: ElevatedButton(
            onPressed: auth.isLoading ? null : _handleLogin,
            style: ElevatedButton.styleFrom(
              backgroundColor: const Color(0xFF005A4E),
              foregroundColor: Colors.white,
              shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
            ),
            child: auth.isLoading 
              ? const SizedBox(height: 20, width: 20, child: CircularProgressIndicator(color: Colors.white, strokeWidth: 2)) 
              : const Text("INGRESAR", style: TextStyle(fontWeight: FontWeight.bold)),
          ),
        ),
        const SizedBox(height: 24),
        Row(
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            const Text("¿No tienes cuenta? "),
            GestureDetector(
              onTap: () => _switchMode('signup_form'),
              child: const Text("Regístrate", style: TextStyle(color: Color(0xFF005A4E), fontWeight: FontWeight.bold)),
            ),
          ],
        )
      ],
    );
  }

  Widget _buildSignupForm(AuthProvider auth) {
    return Column(
      children: [
        TextField(
          controller: _nameController,
          decoration: InputDecoration(
            labelText: "Nombre Completo",
            prefixIcon: const Icon(Icons.person_outline),
            border: OutlineInputBorder(borderRadius: BorderRadius.circular(12)),
          ),
        ),
        const SizedBox(height: 16),
        _buildPhoneInput(),
        const SizedBox(height: 16),
        _buildPasswordInput(label: "Crear contraseña"),
        const SizedBox(height: 32),
        SizedBox(
          width: double.infinity,
          height: 50,
          child: ElevatedButton(
            onPressed: auth.isLoading ? null : _handleSignupFormSubmit,
            style: ElevatedButton.styleFrom(
              backgroundColor: const Color(0xFF005A4E),
              foregroundColor: Colors.white,
              shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
            ),
            child: auth.isLoading 
              ? const SizedBox(height: 20, width: 20, child: CircularProgressIndicator(color: Colors.white, strokeWidth: 2)) 
              : Row(
               mainAxisAlignment: MainAxisAlignment.center,
               children: const [
                 Text("CONTINUAR", style: TextStyle(fontWeight: FontWeight.bold)),
                 SizedBox(width: 8),
                 Icon(Icons.arrow_forward)
               ],
            ),
          ),
        ),
        const SizedBox(height: 24),
        Row(
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            const Text("¿Ya tienes cuenta? "),
            GestureDetector(
              onTap: () => _switchMode('login'),
              child: const Text("Inicia Sesión", style: TextStyle(color: Color(0xFF005A4E), fontWeight: FontWeight.bold)),
            ),
          ],
        )
      ],
    );
  }

  Widget _buildVerificationStep() {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
         Container(
           padding: const EdgeInsets.all(16),
           decoration: BoxDecoration(
             color: Colors.grey.shade50,
             borderRadius: BorderRadius.circular(8),
             border: Border.all(color: Colors.grey.shade200),
           ),
           child: Column(
             children: [
               const Text("TU TOKEN DE SESIÓN", style: TextStyle(fontSize: 10, fontWeight: FontWeight.bold, color: Colors.grey)),
               const SizedBox(height: 8),
               Row(
                 mainAxisAlignment: MainAxisAlignment.center,
                 children: [
                   Text(
                     _activationToken,
                     style: GoogleFonts.robotoMono(fontSize: 24, fontWeight: FontWeight.bold, letterSpacing: 2),
                   ),
                   IconButton(
                     icon: const Icon(Icons.copy, size: 20, color: Color(0xFF005A4E)),
                     onPressed: () {
                       Clipboard.setData(ClipboardData(text: _activationToken));
                       ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text("Token copiado al portapapeles")));
                     },
                   ),
                 ],
               ),
               const SizedBox(height: 8),
               const Text("(Se enviará automáticamente)", style: TextStyle(fontSize: 10, color: Colors.grey)),
             ],
           ),
         ),
         const SizedBox(height: 24),
         ElevatedButton.icon(
           onPressed: _handleWhatsAppVerification,
           icon: const Icon(Icons.message),
           label: const Text("VERIFICAR POR WHATSAPP"),
           style: ElevatedButton.styleFrom(
             backgroundColor: const Color(0xFF25D366), // WhatsApp Green
             foregroundColor: Colors.white,
             padding: const EdgeInsets.symmetric(vertical: 16),
             shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
           ),
         ),
         const SizedBox(height: 16),
         TextButton(
           onPressed: () {
             ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text("Solicitud enviada. Tu cuenta se activará pronto.")));
             _switchMode('login');
           },
           child: const Text("Ya envié el mensaje, Ingresar", style: TextStyle(fontWeight: FontWeight.bold, color: Color(0xFF005A4E))),
         ),
         const SizedBox(height: 8),
         TextButton(
           onPressed: () => _switchMode('signup_form'),
           child: const Text("Corregir número", style: TextStyle(color: Colors.grey)),
         )
      ],
    );
  }

  Widget _buildForgotPassword(AuthProvider auth) {
     if (_forgotPasswordStep == 'form') {
       return Column(
         children: [
           _buildPhoneInput(),
           const SizedBox(height: 16),
           TextField(
            controller: _passwordController,
            obscureText: _obscurePassword,
            decoration: InputDecoration(
              labelText: "Nueva Contraseña",
              prefixIcon: const Icon(Icons.lock_outline),
              suffixIcon: IconButton(
                icon: Icon(_obscurePassword ? Icons.visibility_off : Icons.visibility),
                onPressed: () => setState(() => _obscurePassword = !_obscurePassword),
              ),
              border: OutlineInputBorder(borderRadius: BorderRadius.circular(12)),
            ),
          ),
           const SizedBox(height: 32),
           SizedBox(
             width: double.infinity,
             height: 50,
             child: ElevatedButton(
               onPressed: auth.isLoading ? null : _handleForgotPasswordSubmit,
               style: ElevatedButton.styleFrom(
                 backgroundColor: const Color(0xFF005A4E),
                 foregroundColor: Colors.white,
                 shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
               ),
               child: auth.isLoading 
                 ? const SizedBox(height: 20, width: 20, child: CircularProgressIndicator(color: Colors.white, strokeWidth: 2)) 
                 : const Text("CONTINUAR", style: TextStyle(fontWeight: FontWeight.bold)),
             ),
           ),
           const SizedBox(height: 16),
           TextButton(
             onPressed: () => _switchMode('login'),
             child: const Text("Cancelar", style: TextStyle(color: Colors.grey)),
           )
         ],
       );
     } else if (_forgotPasswordStep == 'verification') {
        return Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
             Container(
               width: double.infinity,
               padding: const EdgeInsets.all(16),
               decoration: BoxDecoration(
                 color: Colors.grey.shade50,
                 borderRadius: BorderRadius.circular(8),
                 border: Border.all(color: Colors.grey.shade200),
               ),
               child: Column(
                 children: [
                   const Text("TU TOKEN DE SESIÓN", style: TextStyle(fontSize: 10, fontWeight: FontWeight.bold, color: Colors.grey)),
                   const SizedBox(height: 8),
                   Row(
                     mainAxisAlignment: MainAxisAlignment.center,
                     children: [
                       Text(
                         _resetToken,
                         style: GoogleFonts.robotoMono(fontSize: 24, fontWeight: FontWeight.bold, letterSpacing: 2),
                       ),
                       IconButton(
                         icon: const Icon(Icons.copy, size: 20, color: Color(0xFF005A4E)),
                         onPressed: () {
                           Clipboard.setData(ClipboardData(text: _resetToken));
                           ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text("Token copiado al portapapeles")));
                         },
                       ),
                     ],
                   ),
                   const SizedBox(height: 8),
                   const Text("(Se enviará automáticamente)", style: TextStyle(fontSize: 10, color: Colors.grey)),
                 ],
               ),
             ),

             ElevatedButton.icon(
               onPressed: _handleResetWhatsApp,
               icon: const Icon(Icons.message),
               label: const Text("SOLICITAR VÍA WHATSAPP"),
               style: ElevatedButton.styleFrom(
                 backgroundColor: const Color(0xFF25D366), 
                 foregroundColor: Colors.white,
                 padding: const EdgeInsets.symmetric(vertical: 16),
                 shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
               ),
             ),
             const SizedBox(height: 16),
             TextButton(
                onPressed: auth.isLoading ? null : _handleResetConfirm,
                child: auth.isLoading 
                  ? const SizedBox(height: 20, width: 20, child: CircularProgressIndicator(strokeWidth: 2)) 
                  : const Text("Ya envié el mensaje, Ingresar", style: TextStyle(fontWeight: FontWeight.bold, color: Color(0xFF005A4E))),
             ),
             TextButton(
               onPressed: () => setState(() => _forgotPasswordStep = 'form'),
               child: const Text("Cambiar de número", style: TextStyle(color: Colors.grey, fontSize: 12)),
             )
          ],
        );
     } else {
       // Pending
       return Column(
         children: [
            const Icon(Icons.access_time, size: 60, color: Colors.blue),
            const SizedBox(height: 16),
            const Text("Verificando Solicitud...", style: TextStyle(fontSize: 18, fontWeight: FontWeight.bold)),
            const SizedBox(height: 8),
            const Text(
              "Una vez procesada tu solicitud, podrás ingresar con tu nueva contraseña.",
              textAlign: TextAlign.center,
              style: TextStyle(color: Colors.grey),
            ),
            const SizedBox(height: 32),
            SizedBox(
             width: double.infinity,
             height: 50,
             child: ElevatedButton(
               onPressed: () => _switchMode('login'),
               style: ElevatedButton.styleFrom(
                 backgroundColor: const Color(0xFF005A4E),
                 foregroundColor: Colors.white,
                 shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
               ),
               child: const Text("VOLVER AL LOGIN", style: TextStyle(fontWeight: FontWeight.bold)),
             ),
           ),
         ],
       );
     }
  }

  Widget _buildPhoneInput() {
    return TextField(
      controller: _phoneController,
      keyboardType: TextInputType.phone,
      maxLength: 8,
      decoration: InputDecoration(
        labelText: "Celular",
        counterText: "",
        prefixIcon: Padding(
            padding: const EdgeInsets.symmetric(horizontal: 12),
            child: Row(
              mainAxisSize: MainAxisSize.min,
              children: [
                 Image.network("https://flagcdn.com/w20/bo.png", width: 24),
                 const SizedBox(width: 8),
                 const Text("+591", style: TextStyle(fontWeight: FontWeight.bold, color: Colors.grey)),
              ],
            ),
        ),
        border: OutlineInputBorder(borderRadius: BorderRadius.circular(12)),
      ),
      style: const TextStyle(fontWeight: FontWeight.bold, letterSpacing: 1.5),
    );
  }
  
  Widget _buildPasswordInput({String label = "Contraseña"}) {
    return TextField(
      controller: _passwordController,
      obscureText: _obscurePassword,
      decoration: InputDecoration(
        labelText: label,
        prefixIcon: const Icon(Icons.lock_outline),
        suffixIcon: IconButton(
          icon: Icon(_obscurePassword ? Icons.visibility_off : Icons.visibility),
          onPressed: () => setState(() => _obscurePassword = !_obscurePassword),
        ),
        border: OutlineInputBorder(borderRadius: BorderRadius.circular(12)),
      ),
    );
  }
}
