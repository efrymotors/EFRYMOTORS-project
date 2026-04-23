import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../providers/store_provider.dart';
import '../providers/auth_provider.dart'; // Import AuthProvider
import '../models/cart_item.dart';
import '../screens/order_tracking_screen.dart';
import 'package:intl/intl.dart';
import '../services/telegram_service.dart';
import 'package:gal/gal.dart';
import 'package:http/http.dart' as http;
import 'dart:io';
import 'package:path_provider/path_provider.dart';
import 'package:permission_handler/permission_handler.dart';
import 'package:image_picker/image_picker.dart';
import '../services/imgbb_service.dart';
import 'dart:math';

class CheckoutScreen extends StatefulWidget {
  const CheckoutScreen({Key? key}) : super(key: key);


  @override
  State<CheckoutScreen> createState() => _CheckoutScreenState();
}

class _CheckoutScreenState extends State<CheckoutScreen> {
  String _step = 'delivery'; // 'delivery', 'payment', 'receipt'
  
  // Delivery State
  String _deliveryType = 'pickup'; // 'pickup', 'delivery'
  String _deliveryAddress = '';
  String? _selectedStoreId;
  // Removed local _authorizedName and _authorizedId
  
  // Payment State
  String _paymentMethod = 'qr'; // 'qr', 'bank'
  bool _fileSelected = false;
  File? _imageFile;
  String? _fileName;
  String? _uploadedImageUrl;
  bool _isSubmitting = false;
  
  // Receipt State
  String _orderCode = '';
  String _orderDate = '';

  final List<Map<String, String>> _bankDetails = [
    { 'id': 'bank', 'label': 'Banco', 'value': 'Banco Mercantil' },
    { 'id': 'account', 'label': 'Cuenta', 'value': '407-1234567-00' },
    { 'id': 'owner', 'label': 'Titular', 'value': 'Efrymotors' },
    { 'id': 'nit', 'label': 'NIT', 'value': '1020304050' },
  ];

  @override
  void initState() {
    super.initState();
    // Fetch data when screen loads
    WidgetsBinding.instance.addPostFrameCallback((_) {
      final storeProvider = Provider.of<StoreProvider>(context, listen: false);
      storeProvider.fetchStores();
      storeProvider.fetchInventory();
      storeProvider.fetchConfig();
    });
  }

  Future<void> _pickImage() async {
    try {
      final ImagePicker picker = ImagePicker();
      final XFile? image = await picker.pickImage(source: ImageSource.gallery, imageQuality: 70);
      
      if (image != null) {
        setState(() {
          _imageFile = File(image.path);
          _fileName = image.name;
          _fileSelected = true;
          _uploadedImageUrl = null; // Reset upload if new file picked
        });
      }
    } catch (e) {
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text("Error al seleccionar imagen: $e")),
      );
    }
  }

  void _submitDelivery() {
    if (_deliveryType == 'delivery' && _deliveryAddress.trim().isEmpty) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text("Por favor ingresa la dirección de entrega.")),
      );
      return;
    }
    if (_deliveryType == 'pickup' && _selectedStoreId == null) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text("Por favor selecciona una tienda.")),
      );
      return;
    }
    setState(() => _step = 'payment');
  }

  Future<void> _submitPayment() async {
    if (!_fileSelected) {
       ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text("Por favor, sube el comprobante de pago.")),
      );
      return;
    }

    setState(() => _isSubmitting = true);

    try {
      final storeProvider = Provider.of<StoreProvider>(context, listen: false);
      final authProvider = Provider.of<AuthProvider>(context, listen: false);
      final user = authProvider.user;

      // Upload Image if selected and not yet uploaded
      if (_fileSelected && _imageFile != null && _uploadedImageUrl == null) {
        // Show uploading message/state if deeper granularity needed, 
        // but _isSubmitting covers the UI blocking.
        // You might want to show a toast or text saying "Uploading..."
        
        final imgUrl = await ImgBBService().uploadImage(_imageFile!);
        if (imgUrl != null) {
          _uploadedImageUrl = imgUrl;
        } else {
           throw Exception("Error al subir la imagen a ImgBB");
        }
      }

      // Generate Code
      final prefix = _deliveryType == 'pickup' ? 'REC' : 'ENV';
      // Use Store ID or rand for Env if not store selected (though logic requires store for pickup)
      // For delivery, store might be null or assigned. Web logic assigns store if pickup.
      // We will generate a random suffix.
      // Generate 6-char random Base36 (0-9, A-Z) for ~2.1 billion combinations
      const _chars = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ';
      final _rnd = Random();
      final _code = List.generate(6, (index) => _chars[_rnd.nextInt(_chars.length)]).join();
      final randomCode = "$prefix-$_code";
      
      final dateStr = DateFormat('dd/MM/yyyy, HH:mm').format(DateTime.now());
      
      final isVip = user?.isVip ?? false;
      
      final orderData = {
        'id': randomCode,
        'date': dateStr,
        'timestamp': DateTime.now().toIso8601String(),
        'total': storeProvider.getTotalCartPrice(isVip: isVip),
        'status': 'pending',
        'deliveryType': _deliveryType,
        'deliveryDetails': _deliveryType == 'pickup' 
            ? { 'storeId': _selectedStoreId } 
            : { 'address': _deliveryAddress, 'storeId': _selectedStoreId }, // Store ID might be null for delivery if not logic forced
        'cart': storeProvider.cart.map((e) => {
          'id': e.product.id,
          'name': e.product.name.isNotEmpty ? e.product.name : e.product.desc,
          'desc': (e.product.price - e.product.getFinalPrice(isVip: isVip)).toStringAsFixed(2), // Discount
          'sku': e.product.sku,
          'price': e.product.price,
          'finalPrice': e.product.getFinalPrice(isVip: isVip),
          'quantity': e.quantity
        }).toList(),
        // 'receipt_base64': ... (We skip actual upload since we are simulating file)
        'receipt_url': _uploadedImageUrl,
        'userId': user?.id,
      };

      // 1. Send Telegram Notification FIRST
      final telegramSuccess = await TelegramService().sendOrderNotification(
        orderId: randomCode,
        orderData: orderData,
      );

      if (!telegramSuccess) {
         if (mounted) { // Ensures context is still valid
           ScaffoldMessenger.of(context).showSnackBar(
             const SnackBar(content: Text("Pedido no exitoso, vuelva a intentarlo")),
           );
         }
         return; // Abort saving if Telegram fails
      }

      // 2. Deduct Inventory (if store selected)
      if (_selectedStoreId != null) {
         await storeProvider.updateInventory(_selectedStoreId!, storeProvider.cart, 'deduct');
      }

      // 3. Save Order in Firebase RTDB
      await storeProvider.saveOrder(randomCode, orderData);

      // Success
      setState(() {
        _orderCode = randomCode;
        _orderDate = dateStr;
        _step = 'receipt';
      });

    } catch (e) {
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text("Error al procesar pedido: $e")),
      );
    } finally {
      if (mounted) setState(() => _isSubmitting = false);
    }
  }

  Future<void> _downloadQR() async {
    final qrUrl = Provider.of<StoreProvider>(context, listen: false).qrUrl;
    if (qrUrl == null || qrUrl.isEmpty) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
           const SnackBar(content: Text("No hay URL de QR disponible")),
        );
      }
      return;
    }

    try {
      // Check/Request Access
      final hasAccess = await Gal.requestAccess();
      if (!hasAccess) {
         if (mounted) {
           ScaffoldMessenger.of(context).showSnackBar(
             const SnackBar(content: Text("Acceso a galería denegado")),
           );
         }
         return;
      }

      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
             const SnackBar(content: Text("Iniciando descarga...")),
        );
      }

      final response = await http.get(Uri.parse(qrUrl));
      if (response.statusCode == 200) {
        final bytes = response.bodyBytes;
        final dir = await getTemporaryDirectory();
        final file = File('${dir.path}/qr_pago.png');
        await file.writeAsBytes(bytes);
        
        await Gal.putImage(file.path, album: 'EfryMotors');
        if (mounted) {
           ScaffoldMessenger.of(context).showSnackBar(
             const SnackBar(content: Text("¡QR guardado en Galería (Álbum: EfryMotors)!")),
           );
        }
      } else {
        throw Exception("Error descarga: ${response.statusCode}");
      }
    } catch (e) {
      if (mounted) {
         ScaffoldMessenger.of(context).showSnackBar(
           SnackBar(content: Text("Error al guardar: $e")),
         );
      }
    }
  }

  Widget build(BuildContext context) {
    final storeProvider = Provider.of<StoreProvider>(context);
    final authProvider = Provider.of<AuthProvider>(context);
    final isVip = authProvider.user?.isVip ?? false;
    final cart = storeProvider.cart;
    final total = storeProvider.getTotalCartPrice(isVip: isVip);
    final stores = storeProvider.stores;
    final inventory = storeProvider.inventory;

    // Filter active stores
    final activeStores = stores.where((s) => s['status'] == 'ACTIVO').toList();

    // Auto-select the first active store by default
    if (_selectedStoreId == null && activeStores.isNotEmpty) {
      WidgetsBinding.instance.addPostFrameCallback((_) {
        if (mounted && _selectedStoreId == null) {
          setState(() {
            _selectedStoreId = activeStores.first['id'];
          });
        }
      });
    }

    // Set default delivery type if no stores available
    // We handle this inside the step builder or rely on user
    return Scaffold(
      backgroundColor: Colors.white,
      body: Column(
        children: [
           // Header
           if (_step != 'receipt')
            Container(
              padding: EdgeInsets.only(
                top: MediaQuery.of(context).padding.top + 16,
                left: 16,
                right: 16,
                bottom: 16
              ),
              decoration: const BoxDecoration(
                color: Color(0xFF005a4e),
              ),
              child: Row(
                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                children: [
                  Row(
                    children: [
                      Icon(
                        _step == 'payment' ? Icons.credit_card : Icons.local_shipping,
                        color: Colors.white,
                      ),
                      const SizedBox(width: 8),
                      Text(
                        _step == 'payment' ? "Pago del Pedido" : "Coordinación de Entrega",
                        style: const TextStyle(
                          color: Colors.white,
                          fontSize: 18,
                          fontWeight: FontWeight.bold,
                        ),
                      ),
                    ],
                  ),
                  IconButton(
                    onPressed: () => Navigator.pop(context),
                    icon: const Icon(Icons.close, color: Colors.white),
                  ),
                ],
              ),
            ),

            // Content
            Expanded(
              child: SafeArea(
                top: false,
                child: _isSubmitting 
                    ? const Center(child: CircularProgressIndicator(color: Color(0xFF005a4e)))
                    : _buildStepContent(cart, total, activeStores, inventory),
              ),
            ),
        ],
      ),
    );
  }

  Widget _buildStepContent(List<CartItem> cart, double total, List<Map<String, dynamic>> stores, Map<String, dynamic> inventory) {
    if (_step == 'delivery') return _buildDeliveryStep(stores, cart, inventory);
    if (_step == 'payment') return _buildPaymentStep(total);
    if (_step == 'receipt') return _buildReceiptStep(cart, total);
    return Container();
  }

  // --- STEP 1: DELIVERY ---
  Widget _buildDeliveryStep(List<Map<String, dynamic>> stores, List<CartItem> cart, Map<String, dynamic> inventory) {
    
    // Auto-select delivery if no stores
    if (stores.isEmpty && _deliveryType == 'pickup') {
       // Avoid setState in build if possible, but here it might be safe as it's conditional
       // Better to just treat as delivery
    }

    return SingleChildScrollView(
      padding: const EdgeInsets.all(24),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          
          if (stores.isNotEmpty) ...[
             const Text("Escoge la sucursal más cercana a ti:", style: TextStyle(fontWeight: FontWeight.bold, fontSize: 14, color: Colors.black87)),
             const SizedBox(height: 12),
             ...stores.map((store) => _buildStoreOption(store, cart, inventory)),
             const SizedBox(height: 24),
          ],

          const Text("Elige modalidad de entrega:", style: TextStyle(fontWeight: FontWeight.bold, fontSize: 14, color: Colors.black87)),
          const SizedBox(height: 12),
          Row(
            children: [
              Expanded(child: _buildDeliveryTypeCard('pickup', 'Recojo', stores.isEmpty ? 'No disponible' : 'Gratis', Icons.store, stores.isEmpty)),
              const SizedBox(width: 16),
              Expanded(child: _buildDeliveryTypeCard('delivery', 'Delivery', 'Costo extra', Icons.local_shipping, false)),
            ],
          ),
          const SizedBox(height: 24),

          if (_deliveryType == 'delivery')
            Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                 Container(
                    padding: const EdgeInsets.all(12),
                    margin: const EdgeInsets.only(bottom: 16),
                    decoration: BoxDecoration(
                      color: Colors.blue[50],
                      border: Border.all(color: Colors.blue[100]!),
                      borderRadius: BorderRadius.circular(4),
                    ),
                    child: Row(
                      children: [
                        Icon(Icons.info_outline, size: 16, color: Colors.blue[800]),
                        const SizedBox(width: 8),
                        Expanded(child: Text("El costo de envío se coordina y paga al recibir el producto.", style: TextStyle(fontSize: 12, color: Colors.blue[800], fontWeight: FontWeight.w500))),
                      ],
                    ),
                  ),
                const Text("Dirección de Entrega:", style: TextStyle(fontWeight: FontWeight.bold, fontSize: 12, color: Colors.black87)),
                 const SizedBox(height: 4),
                 TextField(
                   onChanged: (v) => _deliveryAddress = v,
                   maxLines: 3,
                   decoration: const InputDecoration(
                     hintText: "Calle, número, zona, referencia...",
                     border: OutlineInputBorder(),
                     focusedBorder: OutlineInputBorder(borderSide: BorderSide(color: Color(0xFF005a4e), width: 2)),
                   ),
                 ),
                 const SizedBox(height: 24),
              ],
            ),

          // Authorized Person Section REMOVED - Using Logged-in User Data
          
          const SizedBox(height: 32),
          
          const SizedBox(height: 32),
          
          Row(
            children: [
              TextButton(
                onPressed: () => Navigator.pop(context),
                child: Text("Cancelar", style: TextStyle(color: Colors.grey[600], fontWeight: FontWeight.bold)),
              ),
              const SizedBox(width: 12),
              Expanded(
                child: ElevatedButton.icon(
                  onPressed: _submitDelivery,
                  icon: const Icon(Icons.arrow_forward, size: 18),
                  label: const Text("Continuar al Pago", style: TextStyle(fontWeight: FontWeight.bold)),
                  style: ElevatedButton.styleFrom(
                    padding: const EdgeInsets.symmetric(vertical: 16),
                    backgroundColor: const Color(0xFF005a4e),
                    shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(8)),
                    foregroundColor: Colors.white,
                    elevation: 4,
                  ),
                ),
              ),
            ],
          ),
        ],
      ),
    );
  }

  // --- STEP 2: PAYMENT ---
  Widget _buildPaymentStep(double total) {
    return SingleChildScrollView(
      padding: const EdgeInsets.all(24),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          // Total
          Center(
            child: Column(
              children: [
                Text("Total a Pagar", style: TextStyle(color: Colors.grey[600], fontSize: 14)),
                Text(
                  "Bs ${total.toStringAsFixed(2)}",
                  style: const TextStyle(
                    color: Color(0xFF005a4e),
                    fontSize: 32,
                    fontWeight: FontWeight.bold,
                  ),
                ),
              ],
            ),
          ),
          const SizedBox(height: 24),

          // Method Selection
          const Text(
            "Selecciona Método de Pago:",
            style: TextStyle(fontWeight: FontWeight.bold, fontSize: 14, color: Colors.black87),
          ),
          const SizedBox(height: 12),
          Row(
            children: [
              Expanded(child: _buildPaymentMethodCard('qr', 'Código QR', Icons.qr_code)),
              const SizedBox(width: 16),
              Expanded(child: _buildPaymentMethodCard('bank', 'Depósito', Icons.account_balance)),
            ],
          ),
          const SizedBox(height: 24),

          // Method Details
          Container(
            padding: const EdgeInsets.all(16),
            decoration: BoxDecoration(
              color: Colors.grey[50],
              border: Border.all(color: Colors.grey[200]!),
              borderRadius: BorderRadius.circular(8),
            ),
            child: _paymentMethod == 'qr'
                ? Column(
                    children: [
                      const Text(
                        "Escanea para pagar",
                        style: TextStyle(fontWeight: FontWeight.bold, fontSize: 14),
                      ),
                      const SizedBox(height: 12),
                      Container(
                        padding: const EdgeInsets.all(8),
                        decoration: BoxDecoration(
                          color: Colors.white,
                          border: Border.all(color: Colors.grey[100]!),
                          borderRadius: BorderRadius.circular(4),
                        ),
                        child: Image.network(
                          Provider.of<StoreProvider>(context).qrUrl ?? 'https://placehold.co/200x200/000000/ffffff?text=QR+PAGO',
                          height: 160,
                          width: 160,
                          fit: BoxFit.contain,
                          errorBuilder: (c,o,s) => const Icon(Icons.broken_image, size: 50, color: Colors.grey),
                        ),
                      ),
                      const SizedBox(height: 12),
                      OutlinedButton.icon(
                        onPressed: _downloadQR,
                        icon: const Icon(Icons.download, size: 16),
                        label: const Text("Descargar QR"),
                        style: OutlinedButton.styleFrom(
                          foregroundColor: const Color(0xFF005a4e),
                          side: const BorderSide(color: Color(0xFF005a4e)),
                          shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(20)),
                        ),
                      ),
                      const SizedBox(height: 4),
                      Text("Billetera Móvil / App Bancaria", style: TextStyle(color: Colors.grey[500], fontSize: 12)),
                    ],
                  )
                : Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      const Center(child: Text("Datos Bancarios", style: TextStyle(fontWeight: FontWeight.bold, fontSize: 14))),
                      const SizedBox(height: 12),
                      ..._bankDetails.map((detail) => Padding(
                        padding: const EdgeInsets.only(bottom: 8.0),
                        child: Row(
                          mainAxisAlignment: MainAxisAlignment.spaceBetween,
                          children: [
                            Text("${detail['label']}:", style: TextStyle(color: Colors.grey[600], fontSize: 14)),
                            Row(
                              children: [
                                Text(detail['value']!, style: const TextStyle(fontWeight: FontWeight.bold, color: Colors.black87, fontSize: 14)),
                                const SizedBox(width: 8),
                                InkWell(
                                  onTap: () {
                                    ScaffoldMessenger.of(context).showSnackBar(
                                      SnackBar(content: Text("Copiado: ${detail['value']}")),
                                    );
                                  },
                                  child: Icon(Icons.copy, size: 16, color: Colors.grey[400]),
                                ),
                              ],
                            ),
                          ],
                        ),
                      )).toList(),
                    ],
                  ),
          ),
          const SizedBox(height: 24),

          // Upload Proof
          const Text(
            "Subir Comprobante:",
            style: TextStyle(fontWeight: FontWeight.bold, fontSize: 14, color: Colors.black87),
          ),
          const SizedBox(height: 8),
          InkWell(
            onTap: _pickImage,
            child: Container(
              height: 120,
              decoration: BoxDecoration(
                color: _fileSelected ? const Color(0xFFe6f4f1) : Colors.grey[50], // #e6f4f1 is light teal
                border: Border.all(
                  color: _fileSelected ? const Color(0xFF005a4e) : Colors.grey[300]!,
                  style: _fileSelected ? BorderStyle.solid : BorderStyle.none, 
                  width: 2,
                ),
                borderRadius: BorderRadius.circular(8),
              ),
              child: _fileSelected ? 
                Column(
                  mainAxisAlignment: MainAxisAlignment.center,
                  children: [
                     const Icon(Icons.description, color: Color(0xFF005a4e), size: 32),
                     const SizedBox(height: 8),
                     Text(_fileName!, style: const TextStyle(color: Color(0xFF005a4e), fontWeight: FontWeight.bold, fontSize: 12), textAlign: TextAlign.center),
                     const Text("Clic para cambiar", style: TextStyle(fontSize: 10, color: Colors.grey)),
                  ]
                )
                :
                Column(
                  mainAxisAlignment: MainAxisAlignment.center,
                  children: [
                     // Dashed border effect substitute
                     Icon(Icons.cloud_upload, color: Colors.grey[400], size: 32),
                     const SizedBox(height: 8),
                     Text(
                       "Clic para subir imagen",
                       style: TextStyle(
                         color: Colors.grey[600],
                         fontWeight: FontWeight.w500,
                         fontSize: 14,
                       ),
                     ),
                     const SizedBox(height: 4),
                     Text(
                       "JPG, PNG o PDF",
                       style: TextStyle(color: Colors.grey[400], fontSize: 12),
                     ),
                  ],
                ),
            ),
          ),
          const SizedBox(height: 24),

          // Action Buttons
          Row(
            children: [
              Expanded(
                child: OutlinedButton(
                  onPressed: () => setState(() => _step = 'delivery'),
                  style: OutlinedButton.styleFrom(
                    padding: const EdgeInsets.symmetric(vertical: 16),
                    side: BorderSide(color: Colors.grey[300]!),
                    shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(8)),
                    foregroundColor: Colors.grey[700],
                  ),
                  child: const Text("Atrás", style: TextStyle(fontWeight: FontWeight.bold)),
                ),
              ),
              const SizedBox(width: 12),
              Expanded(
                child: ElevatedButton(
                  onPressed: _fileSelected ? _submitPayment : null,
                  style: ElevatedButton.styleFrom(
                    padding: const EdgeInsets.symmetric(vertical: 16),
                    backgroundColor: const Color(0xFF005a4e),
                    shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(8)),
                    foregroundColor: Colors.white,
                    disabledBackgroundColor: const Color(0xFF005a4e).withOpacity(0.5),
                  ),
                  child: const Text("Finalizar Pedido", style: TextStyle(fontWeight: FontWeight.bold)),
                ),
              ),
            ],
          ),
        ],
      ),
    );
  }

  // --- STEP 3: RECEIPT ---
  Widget _buildReceiptStep(List<CartItem> cart, double total) {
    final user = Provider.of<AuthProvider>(context, listen: false).user;
    final isVip = user?.isVip ?? false;
    final userName = user?.name ?? 'Cliente';
    // Fallback ID: use Phone or ID since we don't have a specific CI field yet
    final userId = user?.phone ?? user?.id ?? '---';

    return SingleChildScrollView(
      padding: EdgeInsets.only(
        top: MediaQuery.of(context).padding.top + 24,
        left: 24,
        right: 24,
        bottom: 24
      ),
      child: Column(
        children: [
           // Receipt Card
           Container(
             decoration: BoxDecoration(
               color: Colors.white,
               borderRadius: BorderRadius.circular(16),
               boxShadow: [
                 BoxShadow(color: Colors.black.withOpacity(0.1), blurRadius: 10, offset: const Offset(0, 4)),
               ],
             ),
             child: Column(
               children: [
                 // Header
                 Container(
                   width: double.infinity,
                   padding: const EdgeInsets.symmetric(vertical: 20),
                   decoration: const BoxDecoration(
                     color: Color(0xFF005a4e),
                     borderRadius: BorderRadius.vertical(top: Radius.circular(16)),
                   ),
                   child: const Column(
                     children: [
                       Icon(Icons.check_circle, color: Colors.yellow, size: 48),
                       SizedBox(height: 8),
                       Text("COMPROBANTE DE PEDIDO", style: TextStyle(color: Colors.white, fontWeight: FontWeight.bold, fontSize: 16, letterSpacing: 1.2)),
                       Text("EFRYMOTORS", style: TextStyle(color: Colors.white70, fontSize: 10)),
                     ],
                   ),
                 ),

                 Padding(
                   padding: const EdgeInsets.all(24),
                   child: Column(
                     children: [
                       // Code
                        Text(
                          _deliveryType == 'pickup' ? 'CÓDIGO DE RECOJO' : 'CÓDIGO DE ENVÍO',
                          style: TextStyle(fontSize: 12, fontWeight: FontWeight.bold, color: Colors.grey[500]),
                        ),
                        const SizedBox(height: 8),
                        Container(
                          padding: const EdgeInsets.symmetric(horizontal: 24, vertical: 12),
                          decoration: BoxDecoration(
                            color: Colors.grey[100],
                            border: Border.all(color: Colors.grey[300]!),
                            borderRadius: BorderRadius.circular(8),
                          ),
                          child: Text(
                            _orderCode,
                            style: const TextStyle(fontSize: 28, fontWeight: FontWeight.w900, letterSpacing: 2, fontFamily: 'monospace'),
                          ),
                        ),
                        const SizedBox(height: 8),
                        Text(
                          "Presenta este código al ${_deliveryType == 'pickup' ? 'recoger' : 'recibir'} tu pedido.",
                          style: TextStyle(fontSize: 10, color: Colors.grey[400]),
                          textAlign: TextAlign.center,
                        ),

                        const SizedBox(height: 24),

                        // Details
                        _buildReceiptRow("Fecha:", _orderDate),
                        _buildReceiptRow("Cliente:", userName, isRightAligned: true),
                        _buildReceiptRow("Celular/ID:", userId, isMonospace: true),
                        _buildReceiptRow(
                          "Método Entrega:", 
                          _deliveryType == 'pickup' ? 'Recojo en Tienda' : 'Delivery',
                          isBoldVal: true,
                          colorVal: const Color(0xFF005a4e)
                        ),
                        
                        const SizedBox(height: 16),
                        const Divider(thickness: 1, color: Color(0xFFEEEEEE)),
                        const SizedBox(height: 16),

                        // Products
                         const Row(
                           children: [
                             Icon(Icons.shopping_bag, size: 14, color: Colors.grey),
                             SizedBox(width: 4),
                             Text("Detalle de Productos", style: TextStyle(fontSize: 12, fontWeight: FontWeight.bold, color: Colors.grey)),
                           ],
                         ),
                         const SizedBox(height: 12),
                         Container(
                           padding: const EdgeInsets.all(12),
                           decoration: BoxDecoration(
                             color: Colors.grey[50],
                             borderRadius: BorderRadius.circular(4),
                           ),
                           child: Column(
                             children: cart.map((item) => Padding(
                               padding: const EdgeInsets.only(bottom: 8.0),
                               child: Row(
                                 children: [
                                   Text("${item.quantity}x", style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 12)),
                                   const SizedBox(width: 8),
                                   Expanded(
                                     child: Column(
                                       crossAxisAlignment: CrossAxisAlignment.start,
                                       children: [
                                          Text(
                                            item.product.name.isNotEmpty ? item.product.name : item.product.desc, 
                                            maxLines: 1, 
                                            overflow: TextOverflow.ellipsis,
                                            style: const TextStyle(fontWeight: FontWeight.w500, fontSize: 12),
                                          ),
                                          Text("ID: ${item.product.sku}", style: const TextStyle(fontSize: 10, color: Colors.grey)),
                                       ],
                                     ),
                                   ),
                                   Text("Bs ${(item.product.getFinalPrice(isVip: isVip) * item.quantity).toStringAsFixed(2)}", style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 12)),
                                 ],
                               ),
                             )).toList(),
                           ),
                         ),

                         const SizedBox(height: 16),
                         Row(
                           mainAxisAlignment: MainAxisAlignment.spaceBetween,
                           children: [
                             const Text("TOTAL PAGADO", style: TextStyle(fontWeight: FontWeight.bold, fontSize: 14)),
                             Text("Bs ${total.toStringAsFixed(2)}", style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 18, color: Color(0xFF005a4e))),
                           ],
                         ),

                         const SizedBox(height: 24),
                         
                         // Warning
                         Container(
                           padding: const EdgeInsets.all(12),
                           decoration: BoxDecoration(
                             color: Colors.yellow[50], 
                             border: Border.all(color: Colors.yellow[100]!),
                             borderRadius: BorderRadius.circular(8)
                           ),
                           child: Row(
                             mainAxisAlignment: MainAxisAlignment.center,
                             children: [
                                Icon(Icons.access_time, size: 16, color: Colors.yellow[800]),
                                const SizedBox(width: 6),
                                Text("Verificando pago. Consulte Rastreo.", style: TextStyle(fontSize: 11, color: Colors.yellow[900], fontWeight: FontWeight.bold))
                             ],
                           ),
                         ),
                     ],
                   ),
                 ),
                 
                 // Dots decoration
                 Container(
                    height: 16,
                    color: Colors.transparent,
                    child: Row(
                      mainAxisAlignment: MainAxisAlignment.spaceEvenly,
                      children: List.generate(12, (_) => Container(width: 12, height: 12, decoration: const BoxDecoration(color: Color(0xFFF3F4F6), shape: BoxShape.circle))),
                    ),
                 ),
                 const SizedBox(height: 8),
               ],
             ),
           ),

           const SizedBox(height: 24),
           
           SizedBox(
             width: double.infinity,
             child: ElevatedButton(
               onPressed: () {
                 Provider.of<StoreProvider>(context, listen: false).clearCart();
                 Navigator.of(context).pushReplacement(
                   MaterialPageRoute(
                     builder: (context) => const OrderTrackingScreen(),
                   ),
                 );
               },
               style: ElevatedButton.styleFrom(
                 padding: const EdgeInsets.symmetric(vertical: 16),
                 backgroundColor: const Color(0xFF005a4e),
                 shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(8)),
                 foregroundColor: Colors.white,
               ),
               child: const Row(
                 mainAxisAlignment: MainAxisAlignment.center,
                 children: [
                   Text("Entendido, Finalizar", style: TextStyle(fontWeight: FontWeight.bold)),
                   SizedBox(width: 8),
                   Icon(Icons.check, size: 18),
                 ],
               ),
             ),
           ),
        ],
      ),
    );
  }

  // --- WIDGET HELPERS ---
  
  Map<String, String> _checkStoreAvailability(String storeId, List<CartItem> cart, Map<String, dynamic> inventory) {
    if (inventory.isEmpty || !inventory.containsKey(storeId)) {
      return {'status': 'out_of_stock', 'details': 'Inventario no disponible'};
    }

    final storeInventory = inventory[storeId];
    if (storeInventory == null) return {'status': 'out_of_stock', 'details': 'Inventario vacío'};

    for (var item in cart) {
      final productId = item.product.id;
      final stock = int.tryParse(storeInventory[productId]?.toString() ?? '0') ?? 0;

      if (stock <= 0) {
        return {'status': 'out_of_stock', 'details': 'Agotado'};
      }

      if (stock < item.quantity) {
        return {'status': 'insufficient', 'details': 'Insuficiente (Disp: $stock)'};
      }
    }
    return {'status': 'ok'};
  }

  // --- WIDGET HELPERS ---
  
  Widget _buildStoreOption(Map<String, dynamic> store, List<CartItem> cart, Map<String, dynamic> inventory) {
    bool isSelected = _selectedStoreId == store['id'];
    bool isActive = store['status'] == 'ACTIVO';

    // Check availability
    Map<String, String> availability = {'status': 'ok'}; 
    bool isAvailable = false;
    
    if (isActive) {
       availability = _checkStoreAvailability(store['id'], cart, inventory);
       isAvailable = availability['status'] == 'ok';
    }
    
    return InkWell(
      onTap: (isActive && isAvailable) ? () => setState(() => _selectedStoreId = store['id']) : null,
      child: Container(
        margin: const EdgeInsets.only(bottom: 12),
        padding: const EdgeInsets.all(12),
        decoration: BoxDecoration(
          color: (isActive && isAvailable)
             ? (isSelected ? const Color(0xFFF0FDFA) : Colors.white) // Using F0FDFA for light teal bg
             : Colors.grey[50],
          border: Border.all(
             color: (isActive && isAvailable) 
               ? (isSelected ? const Color(0xFF005a4e) : Colors.grey[200]!) 
               : Colors.grey[200]!
          ),
          borderRadius: BorderRadius.circular(8),
        ),
        child: Row(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Container(
              padding: const EdgeInsets.all(8),
              decoration: BoxDecoration(
                color: (isActive && isAvailable) 
                   ? (isSelected ? const Color(0xFF005a4e) : Colors.grey[100])
                   : Colors.grey[100],
                shape: BoxShape.circle,
              ),
              child: Icon(Icons.location_on, size: 16, color: (isActive && isAvailable && isSelected) ? Colors.white : Colors.grey[400]),
            ),
            const SizedBox(width: 12),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Row(
                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                    children: [
                       Text(store['name'], style: TextStyle(fontWeight: FontWeight.bold, fontSize: 14, color: (isActive && isAvailable) ? Colors.black87 : Colors.grey[400])),
                       if (!isActive)
                         Container(
                           padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 2),
                           decoration: BoxDecoration(color: Colors.red[50], borderRadius: BorderRadius.circular(4), border: Border.all(color: Colors.red[100]!)),
                           child: Text("CERRADO", style: TextStyle(fontSize: 10, color: Colors.red[800], fontWeight: FontWeight.bold))
                         )
                       else if (!isAvailable)
                         Container(
                           padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 2),
                           decoration: BoxDecoration(color: Colors.orange[50], borderRadius: BorderRadius.circular(4), border: Border.all(color: Colors.orange[100]!)),
                           child: Text(availability['status'] == 'insufficient' ? 'INSUFICIENTE' : 'AGOTADO', style: TextStyle(fontSize: 10, color: Colors.orange[800], fontWeight: FontWeight.bold))
                         ),
                    ],
                  ),
                  Text(store['address'], style: const TextStyle(fontSize: 12, color: Colors.grey)),
                  if (store['responsible'] != null)
                     Text("Atención: ${store['responsible']}", style: TextStyle(fontSize: 10, color: Colors.grey[400])),
                  
                   if (isActive && !isAvailable && availability['details'] != null)
                      Padding(
                        padding: const EdgeInsets.only(top: 4.0),
                        child: Text(availability['details']!, style: const TextStyle(fontSize: 10, color: Colors.red, fontWeight: FontWeight.bold)),
                      ),
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildDeliveryTypeCard(String id, String title, String subtitle, IconData icon, bool isDisabled) {
    bool isSelected = _deliveryType == id;
    if (isDisabled) isSelected = false; // Cannot be selected if disabled

    return InkWell(
      onTap: isDisabled ? null : () => setState(() => _deliveryType = id),
      child: Container(
        padding: const EdgeInsets.symmetric(vertical: 16),
        decoration: BoxDecoration(
          color: isDisabled 
             ? Colors.grey[50]
             : (isSelected ? const Color(0xFFe6f4f1) : Colors.white),
          border: Border.all(
            color: isDisabled 
               ? Colors.grey[200]! 
               : (isSelected ? const Color(0xFF005a4e) : Colors.grey[200]!),
            width: isSelected ? 2 : 1,
          ),
          borderRadius: BorderRadius.circular(8),
        ),
        child: Column(
          children: [
            Icon(icon, color: isDisabled ? Colors.grey[300] : (isSelected ? const Color(0xFF005a4e) : Colors.grey[600]), size: 28),
            const SizedBox(height: 8),
            Text(
              title,
              style: TextStyle(fontWeight: FontWeight.bold, fontSize: 14, color: isDisabled ? Colors.grey[400] : (isSelected ? const Color(0xFF005a4e) : Colors.black87)),
            ),
            Text(
              subtitle,
              style: TextStyle(fontSize: 10, color: isDisabled ? Colors.grey[300] : Colors.grey[500]),
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildPaymentMethodCard(String id, String label, IconData icon) {
    bool isSelected = _paymentMethod == id;
    return InkWell(
      onTap: () => setState(() => _paymentMethod = id),
      child: Container(
        padding: const EdgeInsets.symmetric(vertical: 16),
        decoration: BoxDecoration(
          color: isSelected ? const Color(0xFFe6f4f1) : Colors.white,
          border: Border.all(
            color: isSelected ? const Color(0xFF005a4e) : Colors.grey[200]!,
            width: isSelected ? 2 : 1,
          ),
          borderRadius: BorderRadius.circular(8),
        ),
        child: Column(
          children: [
            Icon(icon, color: isSelected ? const Color(0xFF005a4e) : Colors.grey[600], size: 24),
            const SizedBox(height: 8),
            Text(
              label,
              style: TextStyle(
                fontWeight: FontWeight.bold,
                fontSize: 14,
                color: isSelected ? const Color(0xFF005a4e) : Colors.grey[600],
              ),
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildReceiptRow(String label, String value, {bool isRightAligned = false, bool isMonospace = false, bool isBoldVal = false, Color? colorVal}) {
    return Padding(
      padding: const EdgeInsets.only(bottom: 12.0),
      child: Row(
        mainAxisAlignment: MainAxisAlignment.spaceBetween,
        children: [
          Text(label, style: const TextStyle(color: Colors.grey, fontSize: 13)),
          Expanded(
            child: Text(
              value, 
              textAlign: TextAlign.right,
              style: TextStyle(
                fontWeight: isBoldVal ? FontWeight.bold : FontWeight.w600, 
                fontSize: 13,
                color: colorVal ?? Colors.black87,
                fontFamily: isMonospace ? 'monospace' : null,
              ),
            ),
          ),
        ],
      ),
    );
  }


}
