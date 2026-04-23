import subprocess
import json
import re
import urllib.request
import sys
import time

# URL provided by the user for the web implementation
WEBHOOK_URL = "https://script.google.com/macros/s/AKfycby3tEIaHHUzdntdIjMQEYEzTDxq6uLNd3Qjcd5-ytmPHyBH7VNULszVK033Zn4MYEs2/exec"

def get_whatsapp_notifications():
    """
    Retrieves notifications using termux-notification-list.
    Returns a list of notification objects.
    """
    try:
        # Run the termux-notification-list command
        result = subprocess.run(['termux-notification-list'], capture_output=True, text=True, check=True)
        notifications = json.loads(result.stdout)
        return notifications
    except subprocess.CalledProcessError:
        print("Error: Could not execute termux-notification-list. Make sure you are running this in Termux with the API installed.", file=sys.stderr)
        return []
    except json.JSONDecodeError:
        return []
    except FileNotFoundError:
         print("Error: termux-notification-list command not found. Ensure Termux:API is installed.", file=sys.stderr)
         return []
    except Exception as e:
        print(f"Unexpected error getting notifications: {e}", file=sys.stderr)
        return []

def verify_and_consume_token(token, sender_context):
    """
    Sends the token to the Google Apps Script to be verified.
    """
    payload = {
        "action": "verify_token",
        "token": token,
        "phone_context": sender_context,
        # We send 'AUTO' so the script checks user state (SOLICITUD_PWD)
        "type": "AUTO" 
    }
    
    try:
        req = urllib.request.Request(WEBHOOK_URL)
        req.add_header('Content-Type', 'application/json')
        jsondata = json.dumps(payload).encode('utf-8')
        req.add_header('Content-Length', len(jsondata))
        
        # Timeout 15s
        with urllib.request.urlopen(req, jsondata, timeout=15) as response:
            if response.getcode() == 200:
                res_body = response.read().decode('utf-8')
                result = json.loads(res_body)
                return result
            else:
                return {"status": "error", "message": f"HTTP {response.getcode()}"}
                
    except Exception as e:
        return {"status": "error", "message": str(e)}

# Global set to track processed tokens across all notifications
seen_tokens = set()

def process_notification(notif):
    package_name = notif.get('packageName', '')
    title = notif.get('title', 'Unknown Sender')
    content = notif.get('content', '')
    
    # Filter for WhatsApp
    if "com.whatsapp" in package_name:
        
        # Regex to find token in format SEC-XXXXXX
        match = re.search(r"(SEC-\d+)", content)
        
        if match:
            # token found
            
            token = match.group(1)
            
            # Check if token was already processed in this session
            if token in seen_tokens:
                 # Already processed, skip to avoid loops
                 return
            
            seen_tokens.add(token)
            
            sender = title.strip()
            # Remove +591 prefix if present
            if sender.startswith("+591"):
                sender = sender.replace("+591", "").strip()
                
            print(f"[-] Processing NEW notification...")
            print(f"    >>> SENDER: {sender}")
            print(f"    >>> TOKEN:  {token}")
            
             # --- WEBHOOK CALL ---
            print("    >>> Sending to Server...")
            server_res = verify_and_consume_token(token, sender)
            print(f"    >>> Server Response: {server_res}")
            
            print("-" * 30)
            
            # --- AUTO-REMOVE LOGIC ---
            # Remove the notification from Android to prevent accumulation
            if 'id' in notif:
                try:
                    subprocess.run(['termux-notification-remove', str(notif['id'])], check=False)
                except Exception:
                    pass
        else:
             pass

def main():
    print("[-] Starting notification listener (LOCAL ONLY)...")
    print("[-] Waiting for WhatsApp notifications with 'SEC-XXXXXX' code...")
    
    # Track notifications by ID AND content to detect updates
    # Dictionary format: { str(id): content_string }
    seen_notifications = {}
    
    # 1. INITIALIZATION: Get existing notifications
    print("[-] Initializing: Scanning existing notifications...")
    initial_notifications = get_whatsapp_notifications()
    for n in initial_notifications:
        # Mark IDs as seen
        nid = str(n.get('id', ''))
        content = n.get('content', '')
        if nid:
            seen_notifications[nid] = content
            
    print(f"[-] TRACKING {len(seen_notifications)} existing notifications.")

    # 2. POLLING LOOP
    while True:
        try:
            current_notifications = get_whatsapp_notifications()
            
            # Sort by timestamp to ensure we process in order (Oldest -> Newest)
            current_notifications.sort(key=lambda x: x.get('when', 0) or x.get('postTime', 0))

            for notif in current_notifications:
                # Ensure ID is a string for consistent dict keys
                nid = str(notif.get('id', ''))
                content = notif.get('content', '')
                
                if not nid: continue

                # Check if it's new OR if content has changed
                if nid not in seen_notifications:
                    # New Notification ID
                    seen_notifications[nid] = content
                    process_notification(notif)
                    
                elif seen_notifications[nid] != content:
                    # Content updated (e.g. "2 new messages")
                    seen_notifications[nid] = content
                    process_notification(notif)
                
            time.sleep(1) # Faster poll (1s) for "real-time" feel
            
        except KeyboardInterrupt:
            print("\n[-] Stopped by user.")
            break
        except Exception as e:
            print(f"[!] Error in loop: {e}")
            time.sleep(5)

if __name__ == "__main__":
    main()
