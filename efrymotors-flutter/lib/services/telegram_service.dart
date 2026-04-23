import 'dart:convert';
import 'package:http/http.dart' as http;

class TelegramService {
  // TODO: Replace with your deployed Cloudflare Worker URL
  static const String _workerUrl = 'https://pedidos.efrymotors.workers.dev/';

  Future<bool> sendOrderNotification({
    required String orderId,
    required Map<String, dynamic> orderData,
  }) async {
    if (_workerUrl.contains('YOUR_WORKER')) {
      print("Worker URL not configured.");
      return false;
    }

    try {
      // Worker expects: { orderId, orderData } at /createOrder
      // orderData should check for specific keys if needed for caption, but we pass the whole object
      // to ensure Firebase gets the full record.
      
      final payload = {
        'orderId': orderId,
        'orderData': orderData,
      };

      // Ensure we hit the /createOrder endpoint
      // _workerUrl likely ends with slash based on constant above 'https://pedidos.efrymotors.workers.dev/'
      final uri = Uri.parse('${_workerUrl}createOrder');

      final response = await http.post(
        uri,
        headers: {'Content-Type': 'application/json'},
        body: json.encode(payload),
      );

      if (response.statusCode == 200) {
        return true;
      } else {
        print("Worker Error: ${response.body}");
        return false;
      }
    } catch (e) {
      print("Error sending Telegram notification: $e");
      return false;
    }
  }
}
