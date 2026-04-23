class Product {
  final String id;
  final String brandId;
  final String sku;
  final String image;
  final List<String> images;
  final String name;
  final String desc;
  final Map<String, dynamic> specs; // For dynamic specs (material, bore, etc.)
  final double price;
  final double discount;
  final double? priceVip;
  final double? discountVip;
  final String model;

  const Product({
    required this.id,
    required this.brandId,
    required this.sku,
    required this.image,
    this.images = const [],
    required this.name,
    required this.desc,
    required this.specs,
    required this.price,
    this.discount = 0.0,
    this.priceVip,
    this.discountVip,
    required this.model,
  });

  factory Product.fromJson(Map<String, dynamic> json) {
    return Product(
      id: json['id'] ?? '',
      brandId: json['brandId'] ?? 'universal',
      sku: json['sku'] ?? json['defaultVariant'] ?? '',
      image: json['image'] ?? '',
      images: json['images'] != null ? List<String>.from(json['images']) : (json['image'] != null && json['image'].toString().isNotEmpty ? [json['image']] : []),
      name: json['name'] ?? '',
      desc: json['desc'] ?? '',
      specs: {},
      price: (json['price'] is num) ? (json['price'] as num).toDouble() : 0.0,
      discount: (json['discount'] is num) ? (json['discount'] as num).toDouble() : 0.0,
      priceVip: (json['priceVip'] is num) ? (json['priceVip'] as num).toDouble() : null,
      discountVip: (json['discountVip'] is num) ? (json['discountVip'] as num).toDouble() : null,
      model: json['model'] ?? '',
    );
  }

  double getFinalPrice({bool isVip = false}) {
    if (isVip && priceVip != null && priceVip! > 0) {
      return priceVip!;
    }

    if (isVip && discountVip != null && discountVip! > 0) {
      return price * (1 - discountVip! / 100);
    }

    if (discount > 0) {
      return price * (1 - discount / 100);
    }
    return price;
  }

  double get finalPrice => getFinalPrice(isVip: false);

  Product copyWith({
    String? id,
    String? brandId,
    String? sku,
    String? image,
    List<String>? images,
    String? name,
    String? desc,
    Map<String, dynamic>? specs,
    double? price,
    double? discount,
    double? priceVip,
    double? discountVip,
    String? model,
  }) {
    return Product(
      id: id ?? this.id,
      brandId: brandId ?? this.brandId,
      sku: sku ?? this.sku,
      image: image ?? this.image,
      images: images ?? this.images,
      name: name ?? this.name,
      desc: desc ?? this.desc,
      specs: specs ?? this.specs,
      price: price ?? this.price,
      discount: discount ?? this.discount,
      priceVip: priceVip ?? this.priceVip,
      discountVip: discountVip ?? this.discountVip,
      model: model ?? this.model,
    );
  }
}
