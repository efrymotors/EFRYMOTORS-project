import 'dart:convert';
import 'package:http/http.dart' as http;
import 'package:firebase_auth/firebase_auth.dart';
import '../models/order_model.dart';

class DataService {
  static const String _fbUrl = "https://motorepuestosapp-52409-default-rtdb.firebaseio.com/";
  // REMOVED: _fbSecret - Security Risk
  final FirebaseAuth _auth = FirebaseAuth.instance;

  Future<String?> _getToken() async {
    final user = _auth.currentUser;
    if (user != null) {
      return await user.getIdToken();
    }
    return null;
  }

  // NOTE: fetchAllOrders is DEPRECATED for client use due to security risks. 
  // It reads the entire database. We will remove it or strictly limit it.
  // For admin logic it might be useful, but for now we comment it out or throw error to prevent accidental usage.
  Future<List<OrderModel>> fetchAllOrders() async {
     throw Exception("Security Restriction: Cannot fetch all orders from client.");
  }

  // Parse "dd/MM/yyyy, HH:mm"
  DateTime? _parseDate(String dateStr) {
    try {
      if (dateStr.isEmpty) return null;
      final parts = dateStr.split(', ');
      if (parts.length != 2) return null;
      
      final dateParts = parts[0].split('/');
      final timeParts = parts[1].split(':');
      
      if (dateParts.length != 3 || timeParts.length < 2) return null;

      return DateTime(
        int.parse(dateParts[2]), // Year
        int.parse(dateParts[1]), // Month
        int.parse(dateParts[0]), // Day
        int.parse(timeParts[0]), // Hour
        int.parse(timeParts[1]), // Minute
      );
    } catch (e) {
      return null;
    }
  }

  Future<OrderModel?> fetchOrder(String orderId) async {
    try {
      final token = await _getToken();
      final url = '$_fbUrl/orders/$orderId.json' + (token != null ? '?auth=$token' : '');
      
      final response = await http.get(Uri.parse(url));

      if (response.statusCode == 200) {
        if (response.body == 'null') return null;
        
        final data = json.decode(response.body);
        if (data['id'] == null) data['id'] = orderId;
        
        return OrderModel.fromJson(data);
      } else {
        return null;
      }
    } catch (e) {
      print("Error fetching order: $e");
      return null;
    }
  }

  Future<List<OrderModel>> fetchOrdersByUser(String userId) async {
    try {
      final token = await _getToken();
      
      // Query by userId using Firebase Filtering
      // Requires Index in Rules: ".indexOn": ["userId"]
      final url = '$_fbUrl/orders.json?orderBy="userId"&equalTo="$userId"' + (token != null ? '&auth=$token' : '');
      
      final response = await http.get(Uri.parse(url));

      if (response.statusCode == 200) {
        if (response.body == 'null') return [];
        
        final Map<String, dynamic> data = json.decode(response.body);
        final List<OrderModel> orders = [];
        
        data.forEach((key, value) {
           if (value is Map<String, dynamic>) {
             if (value['id'] == null) value['id'] = key;
             orders.add(OrderModel.fromJson(value));
           }
        });

        // Client-side sorting
        orders.sort((a, b) {
            DateTime? dateA;
            DateTime? dateB;
            if (a.timestamp != null) dateA = DateTime.tryParse(a.timestamp!);
            if (dateA == null) dateA = _parseDate(a.date);
            if (b.timestamp != null) dateB = DateTime.tryParse(b.timestamp!);
            if (dateB == null) dateB = _parseDate(b.date);

            if (dateA == null && dateB == null) return 0;
            if (dateA == null) return 1; 
            if (dateB == null) return -1;
            return dateB.compareTo(dateA); 
        });

        return orders;
      } else {
        print("Failed to load user orders: ${response.statusCode} - ${response.body}");
        throw Exception("Failed to load orders: ${response.statusCode}");
      }
    } catch (e) {
      print("Error fetching user orders: $e");
      rethrow;
    }
  }

  // Poll for status updates (Simple implementation)
  Stream<String> streamOrderStatus(String orderId) async* {
    while (true) {
      await Future.delayed(const Duration(seconds: 4));
      try {
        final token = await _getToken();
        final url = '$_fbUrl/orders/$orderId/status.json' + (token != null ? '?auth=$token' : '');
        
        final response = await http.get(Uri.parse(url));
        if (response.statusCode == 200 && response.body != 'null') {
          var status = json.decode(response.body);
          if (status is String) {
             yield status;
          }
        }
      } catch (e) {
        // Silent fail
      }
    }
  }

  // Check for app updates - PUBLIC READ (No Token needed usually, but depends on rules)
  // We assume 'app_config' is publicly readable.
  Future<Map<String, dynamic>?> checkAppVersion() async {
    try {
      final response = await http.get(Uri.parse('$_fbUrl/app_config.json')); 
      if (response.statusCode == 200 && response.body != 'null') {
        final data = json.decode(response.body);
        return data as Map<String, dynamic>;
      }
    } catch (e) {
      print("Error fetching app config: $e");
    }
    return null;
  }
}
