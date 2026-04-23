import 'package:flutter/foundation.dart';
import 'package:http/http.dart' as http;
import 'package:firebase_auth/firebase_auth.dart';
import 'dart:convert';
import '../models/brand.dart';
import '../models/product.dart';
import '../models/product_group.dart';
import '../models/system.dart';
import '../models/cart_item.dart';
import '../data/mock_data.dart' as mock_data;

class StoreProvider with ChangeNotifier {
  Brand? _selectedBrand;
  String? _selectedCategory;
  String? _selectedSubCategory;
  final List<CartItem> _cart = [];
  String _searchQuery = '';
  
  // Data loading state
  List<Brand> _brands = [];
  Map<String, List<String>> _categories = {};
  Map<String, Product> _catalog = {};
  List<ProductGroup> _groups = [];
  
  // Firebase Data
  List<Map<String, dynamic>> _stores = [];
  Map<String, dynamic> _inventory = {};
  String? _qrUrl;

  bool _isLoading = false;

  final FirebaseAuth _auth = FirebaseAuth.instance;

  Future<String?> _getToken() async {
    final user = _auth.currentUser;
    if (user != null) {
      return await user.getIdToken();
    }
    return null;
  }

  List<Brand> get brands => _brands.isEmpty ? mock_data.brands : _brands;
  // Use fetched stores or fallback to mock if empty (and not loading, potentially)
  List<Map<String, dynamic>> get stores => _stores.isEmpty ? mock_data.stores : _stores;
  Map<String, Product> get catalog => _catalog;
  Map<String, dynamic> get inventory => _inventory;
  String? get qrUrl => _qrUrl;
  
  // Dynamic Systems (Merged with Firebase Categories)
  List<System> get systems {
    // Determine the required type based on selected brand
    String requiredType = 'moto';
    if (_selectedBrand?.id == 'productos') {
      requiredType = 'productos';
    } else if (_selectedBrand?.id == 'accesorios') {
      requiredType = 'accesorios';
    }

    final filteredSystems = mock_data.systems.where((sys) => sys.type == requiredType).toList();

    return filteredSystems.map((sys) {
      // Find matching category in Firebase data
      final dbKey = _categories.keys.firstWhere(
        (k) => k.toUpperCase() == sys.name.toUpperCase(), 
        orElse: () => ''
      );

      List<SubCategory> subs = [];
      if (dbKey.isNotEmpty) {
        final subNames = _categories[dbKey] ?? [];
        subs = subNames.map((name) => SubCategory(
          id: name.toLowerCase().replaceAll(' ', '_'), // Generate an ID
          name: name
        )).toList();
      } else {
        // Fallback to mock subcategories if not in firebase
        subs = sys.subcategories;
      }

      // Return new System with dynamic subcategories
      return System(
        id: sys.id,
        name: sys.name,
        iconName: sys.iconName,
        color: sys.color,
        type: sys.type,
        subcategories: subs,
      );
    }).toList();
  }

  bool get isLoading => _isLoading;
  bool get hasLoadedData => _brands.isNotEmpty;

  Brand? get selectedBrand => _selectedBrand;
  String? get selectedCategory => _selectedCategory;
  String? get selectedSubCategory => _selectedSubCategory;
  List<CartItem> get cart => _cart;
  String get searchQuery => _searchQuery;

  // Total quantity of items in cart
  int get cartItemCount {
    int count = 0;
    for (var item in _cart) {
      count += item.quantity;
    }
    return count;
  }

  double getTotalCartPrice({bool isVip = false}) {
    double total = 0.0;
    for (var item in _cart) {
      total += item.product.getFinalPrice(isVip: isVip) * item.quantity;
    }
    return total;
  }

  // Derived getters
  String get currentCategoryName {
    if (_selectedCategory == null) return '';
    try {
      final sys = systems.firstWhere((s) => s.id == _selectedCategory);
      return sys.name;
    } catch (e) {
      return '';
    }
  }
  
  String get currentSubCategoryName {
    if (_selectedCategory == null || _selectedSubCategory == null) return '';
    try {
      final sys = systems.firstWhere((s) => s.id == _selectedCategory);
      final sub = sys.subcategories.firstWhere((s) => s.id == _selectedSubCategory);
      return sub.name;
    } catch (e) {
      return '';
    }
  }

  System? get currentSystem {
    if (_selectedCategory == null) return null;
    try {
      return systems.firstWhere((s) => s.id == _selectedCategory);
    } catch (e) {
      return null;
    }
  }

  // Actions
  Future<void> fetchBrands({bool isRefresh = false}) async {
    if (!isRefresh) {
      _isLoading = true;
      notifyListeners();
    }

    try {
      final url = Uri.parse('https://motorepuestosapp-52409-default-rtdb.firebaseio.com/models.json');
      final response = await http.get(url);

      if (response.statusCode == 200) {
        final Map<String, dynamic> data = json.decode(response.body);
        final List<Brand> loadedBrands = [];
        data.forEach((key, value) {
          loadedBrands.add(Brand.fromJson(Map<String, dynamic>.from(value)));
        });
        _brands = loadedBrands;
      } else {
        print('Failed to load brands: ${response.statusCode}');
      }
    } catch (error) {
       print('Error fetching brands: $error');
    } finally {
      if (!isRefresh) {
        _isLoading = false;
      }
      notifyListeners();
    }
  }

  Future<void> refreshInitialData() async {
    await Future.wait([
      fetchBrands(isRefresh: true),
      fetchCategories(),
      fetchCatalog(),
      fetchGroups(),
      fetchInventory(),
      fetchStores(),
      fetchConfig(),
    ]);
  }

  Future<void> fetchCategories() async {
     try {
      final url = Uri.parse('https://motorepuestosapp-52409-default-rtdb.firebaseio.com/categories.json');
      final response = await http.get(url);

      if (response.statusCode == 200) {
        final Map<String, dynamic> data = json.decode(response.body);
        final Map<String, List<String>> loadedCats = {};
        
        data.forEach((key, value) {
          if (value is List) {
            loadedCats[key] = List<String>.from(value);
          }
        });
        _categories = loadedCats;
        notifyListeners();
      }
     } catch (e) {
       print('Error fetching categories: $e');
     }
  }

  Future<void> fetchCatalog() async {
     try {
      final url = Uri.parse('https://motorepuestosapp-52409-default-rtdb.firebaseio.com/catalog.json');
      final response = await http.get(url);
      if (response.statusCode == 200) {
        final Map<String, dynamic> data = json.decode(response.body);
        final Map<String, Product> loadedCatalog = {};
        data.forEach((key, value) {
           loadedCatalog[key] = Product.fromJson(Map<String, dynamic>.from(value));
        });
        _catalog = loadedCatalog;
        notifyListeners();
      }
     } catch(e) { print('Error fetching catalog: $e'); }
  }

  Future<void> fetchGroups() async {
    try {
      final url = Uri.parse('https://motorepuestosapp-52409-default-rtdb.firebaseio.com/groups.json');
      final response = await http.get(url);
      if (response.statusCode == 200) {
        final List<dynamic> data = json.decode(response.body) ?? [];
        _groups = data.map((item) => ProductGroup.fromJson(item)).toList();
        notifyListeners();
      }
    } catch (e) { print('Error fetching groups: $e'); }
  }

  Future<void> fetchStores() async {
    try {
      final url = Uri.parse('https://motorepuestosapp-52409-default-rtdb.firebaseio.com/stores.json');
      final response = await http.get(url);
      if (response.statusCode == 200) {
        final Map<String, dynamic> data = json.decode(response.body);
        _stores = [];
        data.forEach((key, value) {
          _stores.add(Map<String, dynamic>.from(value));
        });
        notifyListeners();
      }
    } catch (e) {
      print('Error fetching stores: $e');
    }
  }

  Future<void> fetchInventory() async {
    try {
      final url = Uri.parse('https://motorepuestosapp-52409-default-rtdb.firebaseio.com/inventory.json');
      final response = await http.get(url);
      if (response.statusCode == 200) {
         final dynamic data = json.decode(response.body);
         print("Fetched Inventory Data: $data");
         if (data != null && data is Map) {
            _inventory = Map<String, dynamic>.from(data);
            notifyListeners();
         }
      }
    } catch (e) {
      print('Error fetching inventory: $e');
    }
  }

  Future<void> fetchConfig() async {
    try {
      final url = Uri.parse('https://motorepuestosapp-52409-default-rtdb.firebaseio.com/config.json');
      final response = await http.get(url);
      if (response.statusCode == 200) {
        final data = json.decode(response.body);
        if (data != null && data['url_qr'] != null) {
          _qrUrl = data['url_qr'];
          notifyListeners();
        }
      }
    } catch (e) {
      print('Error fetching config: $e');
    }
  }

  Future<void> saveOrder(String orderId, Map<String, dynamic> orderData) async {
    try {
      final token = await _getToken();
      final url = Uri.parse('https://motorepuestosapp-52409-default-rtdb.firebaseio.com/orders/$orderId.json' + (token != null ? '?auth=$token' : ''));
      final response = await http.put(
        url,
        body: json.encode(orderData),
      );
      if (response.statusCode != 200) {
        throw Exception('Failed to save order: ${response.body}');
      }
    } catch (e) {
      print('Error saving order: $e');
      rethrow;
    }
  }

  Future<void> updateInventory(String storeId, List<CartItem> cart, String action) async {
    try {
      // 1. Fetch current store inventory to ensure we have latest data
      final url = Uri.parse('https://motorepuestosapp-52409-default-rtdb.firebaseio.com/inventory/$storeId.json');
      final response = await http.get(url);
      
      if (response.statusCode != 200) throw Exception('Failed to fetch inventory for update');

      final Map<String, dynamic> storeInventory = json.decode(response.body) ?? {};
      final Map<String, int> updates = {};

      for (var item in cart) {
        // Warning: Product ID structure might differ. Using item.product.id
        // In web: item.id (which is product.id)
        final productId = item.product.id; 
        
        final currentStock = int.tryParse(storeInventory[productId]?.toString() ?? '0') ?? 0;
        final qty = item.quantity;

        int newStock = currentStock;
        if (action == 'deduct') {
            newStock = currentStock - qty;
        } else if (action == 'return') {
            newStock = currentStock + qty;
        }
        
        // We accumulate updates to send. 
        // However, Firebase PATCH needs top-level keys.
        // We will do a PATCH request with the updated values.
        updates[productId] = newStock;
      }

      // 2. Patch updates (Require Token)
      final token = await _getToken();
      final patchUrl = Uri.parse('$url' + (token != null ? '?auth=$token' : ''));
      
      final patchResponse = await http.patch(
        patchUrl,
        body: json.encode(updates),
      );

      if (patchResponse.statusCode != 200) throw Exception('Failed to update inventory');
    
    } catch (e) {
      print("Error updating inventory: $e");
      rethrow;
    }
  }

  Future<void> updateOrderStatus(String orderId, String newStatus) async {
    try {
      final token = await _getToken();
      final url = Uri.parse('https://motorepuestosapp-52409-default-rtdb.firebaseio.com/orders/$orderId.json' + (token != null ? '?auth=$token' : ''));
      final response = await http.patch(
        url,
        body: json.encode({'status': newStatus}),
      );

      if (response.statusCode != 200) {
        throw Exception('Failed to update order status: ${response.body}');
      }
      notifyListeners();
    } catch (e) {
      print('Error updating order status: $e');
      rethrow;
    }
  }


  List<ProductGroup> get displayedGroups {
    if (_selectedCategory == null) return [];
    
    // Get valid subcategory IDs for the current category
    final Set<String> validSubIds = {};
    try {
      final sys = systems.firstWhere((s) => s.id == _selectedCategory);
      validSubIds.addAll(sys.subcategories.map((s) => s.id));
    } catch (_) {}

    if (_groups.isNotEmpty) {
        return _groups.where((g) {
             final gSubId = g.subcategory.toLowerCase().replaceAll(' ', '_');
             
             // If specific subcategory selected, must match it.
             // Otherwise, must be one of the subcategories in the current Category.
             bool matchesSub = false;
             if (_selectedSubCategory != null) {
               matchesSub = gSubId == _selectedSubCategory;
             } else {
               matchesSub = validSubIds.contains(gSubId);
             }

             final matchesBrand = _selectedBrand == null || 
                                  g.brandId == _selectedBrand!.id || 
                                  g.brandId == 'universal' || 
                                  g.model == _selectedBrand!.id;
             return matchesSub && matchesBrand;
        }).toList();
    }
    return [];
  }

  void selectBrand(Brand? brand) {
    _selectedBrand = brand;
    _selectedCategory = null;
    _selectedSubCategory = null;
    notifyListeners();
  }

  void selectCategory(String? categoryId) {
    _selectedCategory = categoryId;
    _selectedSubCategory = null;
    notifyListeners();
  }

  void selectSubCategory(String? subCategoryId) {
    _selectedSubCategory = subCategoryId;
    notifyListeners();
  }

  // --- Cart Management (Quantity Logic) ---

  void addToCart(Product product) {
    // Check if this specific product configuration (ID + Brand Context) is already in cart
    try {
      final existingItem = _cart.firstWhere((item) => 
        item.product.id == product.id && 
        item.product.brandId == product.brandId
      );
      existingItem.quantity++;
    } catch (e) {
      // Not found, add new
      _cart.add(CartItem(product: product));
    }
    notifyListeners();
  }

  void removeFromCart(CartItem item) {
    _cart.remove(item);
    notifyListeners();
  }

  void incrementQuantity(CartItem item) {
    item.quantity++;
    notifyListeners();
  }

  void decrementQuantity(CartItem item) {
    if (item.quantity > 1) {
      item.quantity--;
    } else {
      // Optional: Logic to remove if reaches 0 can go here
    }
    notifyListeners();
  }

  void clearCart() {
    _cart.clear();
    notifyListeners();
  }

  void setSearchQuery(String query) {
    _searchQuery = query;
    notifyListeners();
  }

  void clearSelection() {
    _selectedBrand = null;
    _selectedCategory = null;
    _selectedSubCategory = null;
    notifyListeners();
  }

  bool goBack() {
    if (_selectedSubCategory != null) {
      _selectedSubCategory = null;
      notifyListeners();
      return true;
    } else if (_selectedCategory != null) {
      _selectedCategory = null;
      notifyListeners();
      return true;
    } else if (_selectedBrand != null) {
      _selectedBrand = null;
      notifyListeners();
      return true;
    }
    return false;
  }

  List<Product> get displayedProducts {
    if (_selectedCategory == null) return [];
    
    // If specific subcategory selected, filter by it.
    // If not, we'd need to aggregate all products from all subcategories in this category.
    // Since mock_data.products is a Map<SubCatID, List<Product>>, we can do this.
    
    List<Product> candidateProducts = [];

    if (_selectedSubCategory != null) {
      candidateProducts = mock_data.products[_selectedSubCategory] ?? [];
    } else {
       // Aggregate all valid subcategories
       try {
        final sys = systems.firstWhere((s) => s.id == _selectedCategory);
        for (var sub in sys.subcategories) {
          if (mock_data.products.containsKey(sub.id)) {
            candidateProducts.addAll(mock_data.products[sub.id]!);
          }
        }
      } catch (_) {}
    }
    
    if (_selectedBrand == null) return candidateProducts;

    return candidateProducts.where((p) => 
      p.brandId == _selectedBrand!.id || p.brandId == 'universal'
    ).toList();
  }

  int getProductStock(String productId) {
    int total = 0;
    _inventory.forEach((storeId, storeData) {
      if (storeData is Map && storeData.containsKey(productId)) {
        final qty = int.tryParse(storeData[productId].toString()) ?? 0;
        total += qty;
      }
    });
    return total;
  }
}
