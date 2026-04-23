class OrderModel {
  final String id;
  final String date;
  final double total;
  final int itemsCount;
  final String status;
  final String deliveryType;
  final List<OrderCartItem> cart;
  final String? receiptBase64;
  final String? receiptUrl;

  final String? userId;
  final String? userName;
  final String? phoneNumber;
  final String? timestamp;

  OrderModel({
    required this.id,
    required this.date,
    required this.total,
    required this.itemsCount,
    required this.status,
    required this.deliveryType,
    required this.cart,
    this.receiptBase64,
    this.receiptUrl,
    this.userId,
    this.userName,
    this.phoneNumber,
    this.timestamp,
  });

  factory OrderModel.fromJson(Map<String, dynamic> json) {
    var cartList = json['cart'] as List? ?? [];
    List<OrderCartItem> cartItems = cartList.map((i) => OrderCartItem.fromJson(i)).toList();

    return OrderModel(
      id: json['id'] ?? '',
      date: json['date'] ?? '',
      total: (json['total'] ?? 0).toDouble(),
      itemsCount: json['items'] ?? (cartItems.length), // Fallback to list length if items count is missing
      status: json['status'] ?? 'pending',
      deliveryType: json['deliveryType'] ?? 'pickup',
      cart: cartItems,
      receiptBase64: json['receipt_base64'],
      receiptUrl: json['receipt_url'],
      userId: json['userId'],
      userName: json['userName'],
      phoneNumber: json['phoneNumber'],
      timestamp: json['timestamp'],
    );
  }
}

class OrderCartItem {
  final String id;
  final int quantity;
  final String desc;
  final double finalPrice;

  OrderCartItem({
    required this.id,
    required this.quantity,
    required this.desc,
    required this.finalPrice,
  });

  factory OrderCartItem.fromJson(Map<String, dynamic> json) {
    return OrderCartItem(
      id: json['id'] ?? '',
      quantity: json['quantity'] ?? 0,
      desc: json['desc'] ?? '',
      finalPrice: (json['finalPrice'] ?? 0).toDouble(),
    );
  }
}
