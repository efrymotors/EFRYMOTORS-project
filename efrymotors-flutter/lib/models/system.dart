import 'package:flutter/material.dart';

class SubCategory {
  final String id;
  final String name;

  const SubCategory({
    required this.id,
    required this.name,
  });
}



class System {
  final String id;
  final String name;
  final String iconName; // We'll store the icon name to map to an IconData later
  final Color color;
  final List<SubCategory> subcategories;
  final String type;

  const System({
    required this.id,
    required this.name,
    required this.iconName,
    required this.color,
    required this.subcategories,
    this.type = 'moto', // Default to moto for existing ones
  });
}
