import 'dart:convert';
import 'dart:io';
import 'package:http/http.dart' as http;
import 'package:flutter/foundation.dart';

class ImgBBService {
  // Using the shared Cloudflare Worker
  static const String _workerUrl = 'https://pedidos.efrymotors.workers.dev/upload';

  Future<String?> uploadImage(File imageFile) async {
    try {
      // We post to the worker /upload endpoint
      // The worker appends the API Key securely
      final request = http.MultipartRequest('POST', Uri.parse(_workerUrl));
      
      final multipartFile = await http.MultipartFile.fromPath(
        'image', // ImgBB expects 'image' field
        imageFile.path,
      );
      
      request.files.add(multipartFile);
      
      final streamedResponse = await request.send();
      final response = await http.Response.fromStream(streamedResponse);

      if (response.statusCode == 200) {
        final Map<String, dynamic> jsonResponse = json.decode(response.body);
        if (jsonResponse['success'] == true) {
          if (kDebugMode) {
            print('ImgBB Upload Success: ${jsonResponse['data']['url']}');
          }
          return jsonResponse['data']['url'];
        } else {
          print('ImgBB API Error: ${jsonResponse['error']}');
          return null;
        }
      } else {
        print('ImgBB HTTP Error: ${response.statusCode}');
        print('Body: ${response.body}');
        return null;
      }
    } catch (e) {
      print('ImgBB Exception: $e');
      return null;
    }
  }
}
