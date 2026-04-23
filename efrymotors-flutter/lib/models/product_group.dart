class ProductGroup {
  final String name;
  final String category;
  final String subcategory;
  final String model;
  final String brandId;
  final double discount;
  final double? discountVip;
  final Map<String, String> variants; // Variant Name -> Catalog ID
  final String? defaultVariant;
  
  // Optional pre-filled display info
  final double? listPrice;
  final String? listImage;

  const ProductGroup({
    required this.name,
    required this.category,
    required this.subcategory,
    required this.model,
    required this.brandId,
    required this.discount,
    this.discountVip,
    required this.variants,
    this.defaultVariant,
    this.listPrice,
    this.listImage,
  });

  factory ProductGroup.fromJson(Map<String, dynamic> json) {
    Map<String, String> vars = {};
    if (json['variants'] != null) {
      Map<String, dynamic> vMap = Map<String, dynamic>.from(json['variants']);
      vMap.forEach((key, value) {
        vars[key] = value.toString();
      });
    }

    return ProductGroup(
      name: json['name'] ?? '',
      category: json['category'] ?? '',
      subcategory: json['subcategory'] ?? '',
      model: json['model'] ?? '',
      brandId: json['brandId'] ?? 'universal',
      discount: (json['discount'] is num) ? (json['discount'] as num).toDouble() : 0.0,
      discountVip: (json['discountVip'] is num) ? (json['discountVip'] as num).toDouble() : null,
      variants: vars,
      defaultVariant: json['defaultVariant'],
      listPrice: (json['price'] is num) ? (json['price'] as num).toDouble() : null,
      listImage: json['image'],
    );
  }
}
