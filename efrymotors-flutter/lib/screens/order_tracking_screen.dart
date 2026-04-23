import 'package:flutter/material.dart';
import 'package:google_fonts/google_fonts.dart';
import 'package:intl/intl.dart';
import 'package:provider/provider.dart';
import '../models/order_model.dart';
import '../services/data_service.dart';
import '../providers/auth_provider.dart';
import '../providers/store_provider.dart';

class OrderTrackingScreen extends StatefulWidget {
  const OrderTrackingScreen({super.key});

  @override
  State<OrderTrackingScreen> createState() => _OrderTrackingScreenState();
}

class _OrderTrackingScreenState extends State<OrderTrackingScreen> {
  final DataService _dataService = DataService();
  
  // State for view mode: 'list' or 'detail'
  String _viewMode = 'list';
  
  // State for List View
  List<OrderModel> _orders = [];
  bool _isLoadingList = true;
  String? _listError;

  // State for Detail View
  OrderModel? _selectedOrder;

  @override
  void initState() {
    super.initState();
    _loadOrders();
  }

  Future<void> _loadOrders() async {
    setState(() {
      _isLoadingList = true;
      _listError = null;
    });

    try {
      final user = Provider.of<AuthProvider>(context, listen: false).user;
      
      List<OrderModel> fetchedOrders = [];
      if (user != null) {
        fetchedOrders = await _dataService.fetchOrdersByUser(user.id);
      } else {
        // Guest
        fetchedOrders = [];
      }

      setState(() {
        _orders = fetchedOrders;
        _isLoadingList = false;
      });

    } catch (e) {
      setState(() {
        _listError = "Error cargando historial";
        _isLoadingList = false;
      });
    }
  }

  void _selectOrder(OrderModel order) {
    setState(() {
      _selectedOrder = order;
      _viewMode = 'detail';
    });
  }

  void _backToList() {
    setState(() {
      _selectedOrder = null;
      _viewMode = 'list';
    });
  }

  @override
  Widget build(BuildContext context) {
    // If we are in detail mode, show the detail view
    // We can use a PopScope (WillPopScope deprecated) to handle Android back button if desired,
    // but for now keeping it simple with UI back button.
    
    return Scaffold(
      backgroundColor: Colors.white,
      appBar: AppBar(
        title: Text(_viewMode == 'list' ? "Mis Pedidos" : "Detalle de Pedido"),
        leading: IconButton(
          icon: const Icon(Icons.arrow_back),
          onPressed: () {
            if (_viewMode == 'detail') {
              _backToList();
            } else {
              Navigator.of(context).pop();
            }
          },
        ),
        actions: [
          if (_viewMode == 'list')
            IconButton(
              icon: const Icon(Icons.refresh),
              onPressed: _loadOrders,
            )
        ],
      ),
      body: _viewMode == 'list' ? _buildList() : _buildOrderDetails(_selectedOrder!),
    );
  }

  Widget _buildList() {
    if (_isLoadingList) {
      return const Center(child: CircularProgressIndicator(color: Color(0xFF005A4E)));
    }

    if (_listError != null) {
      return Center(
        child: Column(
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            const Icon(Icons.error_outline, size: 48, color: Colors.grey),
            const SizedBox(height: 16),
            Text(_listError!),
            TextButton(onPressed: _loadOrders, child: const Text("Reintentar"))
          ],
        ),
      );
    }

    if (_orders.isEmpty) {
      return Center(
        child: Column(
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            const Icon(Icons.history, size: 64, color: Colors.grey),
            const SizedBox(height: 16),
            Text(
              "No tienes pedidos registrados",
              style: GoogleFonts.inter(fontSize: 18, color: Colors.grey),
            ),
          ],
        ),
      );
    }

    return RefreshIndicator(
      onRefresh: _loadOrders,
      color: const Color(0xFF005A4E),
      child: ListView.builder(
        padding: const EdgeInsets.all(12),
        itemCount: _orders.length,
        itemBuilder: (context, index) {
          final order = _orders[index];
          return _buildOrderCard(order);
        },
      ),
    );
  }

  Widget _buildOrderCard(OrderModel order) {
    Color statusColor;
    Color statusBgColor;
    String statusText;
    IconData statusIcon;

    switch (order.status) {
      case 'verified':
        statusColor = Colors.blue.shade700;
        statusBgColor = Colors.blue.shade50;
        statusText = "Verificado";
        statusIcon = Icons.check_circle_outline;
        break;
      case 'delivered':
        statusColor = const Color(0xFF005A4E);
        statusBgColor = const Color(0xFFE0F2F1); // Teal 50
        statusText = "Entregado";
        statusIcon = Icons.check_circle;
        break;
      case 'rejected':
        statusColor = Colors.red.shade700;
        statusBgColor = Colors.red.shade50;
        statusText = "Rechazado";
        statusIcon = Icons.cancel_outlined;
        break;
      default:
        statusColor = Colors.amber.shade900;
        statusBgColor = Colors.amber.shade50;
        statusText = "Pendiente";
        statusIcon = Icons.access_time;
    }

    return Container(
      margin: const EdgeInsets.only(bottom: 16),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(16),
        boxShadow: [
          BoxShadow(
            color: Colors.black.withOpacity(0.04),
            blurRadius: 16,
            offset: const Offset(0, 4),
          ),
        ],
        border: Border.all(color: Colors.grey.shade100),
      ),
      child: Material(
        color: Colors.transparent,
        borderRadius: BorderRadius.circular(16),
        child: InkWell(
          onTap: () => _selectOrder(order),
          borderRadius: BorderRadius.circular(16),
          child: Padding(
            padding: const EdgeInsets.all(20),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                // HEADER: ID and Date
                Row(
                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                  children: [
                    Container(
                      padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
                      decoration: BoxDecoration(
                        color: Colors.grey.shade100,
                        borderRadius: BorderRadius.circular(8),
                      ),
                      child: Text(
                        order.id,
                        style: GoogleFonts.robotoMono(
                          fontWeight: FontWeight.bold,
                          color: Colors.black87,
                          fontSize: 14,
                        ),
                      ),
                    ),
                    Text(
                      order.date,
                      style: GoogleFonts.inter(
                        fontSize: 12,
                        color: Colors.grey.shade500,
                        fontWeight: FontWeight.w500,
                      ),
                    ),
                  ],
                ),
                
                const Padding(
                  padding: EdgeInsets.symmetric(vertical: 12),
                  child: Divider(height: 1, thickness: 0.5),
                ),

                // MIDDLE: Status and Delivery Type
                Row(
                  children: [
                    // Status Chip
                    Container(
                      padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 6),
                      decoration: BoxDecoration(
                        color: statusBgColor,
                        borderRadius: BorderRadius.circular(20),
                        border: Border.all(color: statusColor.withOpacity(0.2)),
                      ),
                      child: Row(
                        mainAxisSize: MainAxisSize.min,
                        children: [
                          Icon(statusIcon, size: 14, color: statusColor),
                          const SizedBox(width: 6),
                          Text(
                            statusText.toUpperCase(),
                            style: GoogleFonts.inter(
                              fontSize: 10,
                              fontWeight: FontWeight.bold,
                              color: statusColor,
                              letterSpacing: 0.5,
                            ),
                          ),
                        ],
                      ),
                    ),
                    const Spacer(),
                    // Delivery Type
                    Row(
                      children: [
                        Icon(
                          order.deliveryType == 'pickup' ? Icons.storefront : Icons.local_shipping_outlined,
                          size: 16,
                          color: Colors.grey.shade600,
                        ),
                        const SizedBox(width: 4),
                        Text(
                          order.deliveryType == 'pickup' ? "Recojo" : "Delivery",
                          style: GoogleFonts.inter(
                            fontSize: 12,
                            fontWeight: FontWeight.w600,
                            color: Colors.grey.shade700,
                          ),
                        ),
                      ],
                    ),
                  ],
                ),

                const SizedBox(height: 16),

                // FOOTER: Total Price and Arrow
                Row(
                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                  crossAxisAlignment: CrossAxisAlignment.end,
                  children: [
                    Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          "TOTAL",
                          style: GoogleFonts.inter(
                            fontSize: 10,
                            fontWeight: FontWeight.bold,
                            color: Colors.grey.shade400,
                            letterSpacing: 1,
                          ),
                        ),
                        const SizedBox(height: 2),
                        Text(
                          "Bs${order.total.toStringAsFixed(2)}",
                          style: GoogleFonts.inter(
                            fontWeight: FontWeight.w900,
                            fontSize: 22,
                            color: const Color(0xFF005A4E),
                          ),
                        ),
                      ],
                    ),
                    Container(
                      padding: const EdgeInsets.all(8),
                      decoration: BoxDecoration(
                        color: const Color(0xFF005A4E).withOpacity(0.1),
                        borderRadius: BorderRadius.circular(12),
                      ),
                      child: const Icon(Icons.arrow_forward, color: Color(0xFF005A4E), size: 20),
                    ),
                  ],
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }

  Widget _buildOrderDetails(OrderModel order) {
    Color statusColor;
    IconData statusIcon;
    String statusText;

    switch (order.status) {
      case 'verified':
        statusColor = Colors.blue.shade600;
        statusIcon = Icons.check_circle;
        statusText = "Pago Verificado";
        break;
      case 'delivered':
        statusColor = const Color(0xFF005A4E);
        statusIcon = Icons.check_circle_outline;
        statusText = "Pedido Entregado";
        break;
      case 'rejected':
        statusColor = Colors.red.shade600;
        statusIcon = Icons.cancel;
        statusText = "Pago Rechazado";
        break;
      default:
        statusColor = Colors.amber.shade700;
        statusIcon = Icons.access_time_filled;
        statusText = "Pago Pendiente";
    }

    return SafeArea(
      top: false,
      child: SingleChildScrollView(
        padding: const EdgeInsets.all(16),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            // Header Card
            Card(
              elevation: 4,
              shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(16)),
              clipBehavior: Clip.antiAlias,
              child: Column(
                children: [
                  Container(
                    width: double.infinity,
                    padding: const EdgeInsets.all(20),
                    color: statusColor,
                    child: Column(
                      children: [
                        Icon(statusIcon, color: Colors.white, size: 48),
                        const SizedBox(height: 8),
                        Text(
                          statusText.toUpperCase(),
                          style: GoogleFonts.inter(
                            color: Colors.white,
                            fontWeight: FontWeight.w900,
                            fontSize: 18,
                            letterSpacing: 1.2,
                          ),
                        ),
                        const SizedBox(height: 4),
                        Text(
                          "EFRYMOTORS",
                          style: GoogleFonts.inter(color: Colors.white70, fontSize: 10),
                        )
                      ],
                    ),
                  ),
                  Padding(
                    padding: const EdgeInsets.all(20),
                    child: Column(
                      children: [
                        const Text("CÓDIGO DE PEDIDO", style: TextStyle(fontSize: 10, fontWeight: FontWeight.bold, color: Colors.grey)),
                        const SizedBox(height: 4),
                        Container(
                          padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 8),
                          decoration: BoxDecoration(
                            color: Colors.grey.shade100,
                            borderRadius: BorderRadius.circular(8),
                            border: Border.all(color: Colors.grey.shade300),
                          ),
                          child: Text(
                            order.id,
                            style: GoogleFonts.robotoMono(
                              fontSize: 24,
                              fontWeight: FontWeight.w900,
                              letterSpacing: 2,
                              color: Colors.black87
                            ),
                          ),
                        ),
                        const SizedBox(height: 24),
                        _buildInfoRow("Fecha:", order.date),
                        _buildInfoRow("Método:", order.deliveryType == 'pickup' ? "RECOJO EN TIENDA" : "DELIVERY"),
                        
                        const Divider(height: 32),
                        
                        Align(
                           alignment: Alignment.centerLeft,
                           child: Text(
                             "PRODUCTOS (${order.itemsCount})",
                             style: const TextStyle(fontSize: 12, fontWeight: FontWeight.bold, color: Colors.grey),
                           ),
                        ),
                        const SizedBox(height: 12),
                        ...order.cart.map((item) => Padding(
                          padding: const EdgeInsets.only(bottom: 8.0),
                          child: Row(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Text("${item.quantity}x", style: const TextStyle(fontWeight: FontWeight.bold, color: Colors.black54)),
                              const SizedBox(width: 8),
                              Expanded(child: Text(item.desc, style: const TextStyle(fontWeight: FontWeight.w500))),
                              Text("Bs${(item.finalPrice * item.quantity).toStringAsFixed(2)}", style: const TextStyle(fontWeight: FontWeight.bold)),
                            ],
                          ),
                        )),
  
                        const Divider(height: 32),
                        
                        Row(
                          mainAxisAlignment: MainAxisAlignment.spaceBetween,
                          children: [
                            const Text("TOTAL", style: TextStyle(fontWeight: FontWeight.bold, fontSize: 16)),
                            Text(
                              "Bs${order.total.toStringAsFixed(2)}",
                              style: const TextStyle(fontWeight: FontWeight.w900, fontSize: 24, color: Color(0xFF005A4E)),
                            ),
                          ],
                        ),
                      ],
                    ),
                  ),
                ],
              ),
            ),
            
            const SizedBox(height: 16),
            if (order.receiptUrl != null && order.receiptUrl!.isNotEmpty)
               OutlinedButton.icon(
                 onPressed: () {
                   showDialog(
                     context: context,
                     builder: (context) => Dialog(
                       child: Column(
                         mainAxisSize: MainAxisSize.min,
                         children: [
                           AppBar(
                             title: const Text("Comprobante de Pago"),
                             leading: IconButton(
                               icon: const Icon(Icons.close),
                               onPressed: () => Navigator.pop(context),
                             ),
                           ),
                           InteractiveViewer(
                             child: Image.network(
                               order.receiptUrl!,
                               loadingBuilder: (context, child, loadingProgress) {
                                 if (loadingProgress == null) return child;
                                 return const Center(child: CircularProgressIndicator());
                               },
                               errorBuilder: (context, error, stackTrace) => 
                                 const Center(child: Padding(
                                   padding: EdgeInsets.all(20.0),
                                   child: Text("Error cargando imagen"),
                                 )),
                             ),
                           ),
                         ],
                       ),
                     ),
                   );
                 },
                 icon: const Icon(Icons.receipt),
                 label: const Text("Ver Comprobante"),
                 style: OutlinedButton.styleFrom(
                   foregroundColor: const Color(0xFF005A4E),
                   side: const BorderSide(color: Color(0xFF005A4E)),
                   padding: const EdgeInsets.symmetric(vertical: 16)
                 ),
               ),
  
            if (order.status == 'verified')
              Padding(
                padding: const EdgeInsets.only(top: 16.0),
                child: ElevatedButton.icon(
                  onPressed: () async {
                    final confirm = await showDialog<bool>(
                      context: context,
                      builder: (ctx) => AlertDialog(
                        title: const Text("Confirmar Recepción"),
                        content: const Text("¿Confirmas que has recibido tu pedido correctamente?"),
                        actions: [
                          TextButton(onPressed: () => Navigator.pop(ctx, false), child: const Text("Cancelar")),
                          TextButton(onPressed: () => Navigator.pop(ctx, true), child: const Text("Confirmar")),
                        ],
                      ),
                    );
  
                    if (confirm == true) {
                      try {
                        await Provider.of<StoreProvider>(context, listen: false)
                            .updateOrderStatus(order.id, 'delivered');
                        
                        if (context.mounted) {
                          _loadOrders(); // Refresh list to update UI local state
                          _backToList(); // Go back or stay? Web stays but updates UI. 
                          // Let's stay and update local object if possible, or just refresh list and go back. 
                          // For simplicity, let's refresh and show success snackbar.
                           ScaffoldMessenger.of(context).showSnackBar(
                            const SnackBar(content: Text("¡Pedido marcado como entregado!")),
                          );
                        }
                      } catch (e) {
                        if (context.mounted) {
                          ScaffoldMessenger.of(context).showSnackBar(
                            SnackBar(content: Text("Error: $e")),
                          );
                        }
                      }
                    }
                  },
                  icon: const Icon(Icons.thumb_up),
                  label: const Text("Confirmar que recibí mi pedido"),
                  style: ElevatedButton.styleFrom(
                    backgroundColor: const Color(0xFF005A4E),
                    foregroundColor: Colors.white,
                    padding: const EdgeInsets.symmetric(vertical: 16),
                    elevation: 4,
                    shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(8)),
                  ),
                ),
              ),
              
            if (order.status == 'delivered')
               Container(
                 margin: const EdgeInsets.only(top: 16),
                 padding: const EdgeInsets.all(12),
                 decoration: BoxDecoration(
                   color: Colors.green.shade50,
                   border: Border.all(color: Colors.green.shade200),
                   borderRadius: BorderRadius.circular(8),
                 ),
                 child: Column(
                   children: [
                     Icon(Icons.check_circle, color: const Color(0xFF005A4E), size: 32),
                     const SizedBox(height: 8),
                     const Text(
                       "¡Pedido Completado!",
                       style: TextStyle(fontWeight: FontWeight.bold, color: Color(0xFF005A4E)),
                     ),
                     const Text(
                       "Gracias por confirmar la recepción.",
                       style: TextStyle(fontSize: 12, color: Colors.black54),
                     ),
                   ],
                 ),
               ),
          ],
        ),
      ),
    );
  }

  Widget _buildInfoRow(String label, String value) {
    return Padding(
      padding: const EdgeInsets.symmetric(vertical: 4),
      child: Row(
        mainAxisAlignment: MainAxisAlignment.spaceBetween,
        children: [
          Text(label, style: const TextStyle(color: Colors.grey)),
          Text(value, style: const TextStyle(fontWeight: FontWeight.bold, color: Colors.black87)),
        ],
      ),
    );
  }
}
