class UserModel {
  final String id;
  final String name;
  final String phone;
  final String email;
  final bool isVip;

  UserModel({
    required this.id,
    required this.name,
    required this.phone,
    required this.email,
    this.isVip = false,
  });

  factory UserModel.fromJson(Map<String, dynamic> json) {
    return UserModel(
      id: json['id'] ?? '',
      name: json['name'] ?? 'Usuario',
      phone: json['phone'] ?? '',
      email: json['email'] ?? '',
      isVip: json['isVip'] ?? false,
    );
  }

  Map<String, dynamic> toJson() {
    return {
      'id': id,
      'name': name,
      'phone': phone,
      'email': email,
      'isVip': isVip,
    };
  }
}
