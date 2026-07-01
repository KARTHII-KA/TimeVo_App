package com.timevo.store.controller;

import com.timevo.store.dto.OrderDTO;
import com.timevo.store.dto.OrderItemDTO;
import com.timevo.store.dto.OrderRequest;
import com.timevo.store.model.User;
import com.timevo.store.service.OrderService;
import com.timevo.store.service.UserService;
import jakarta.validation.Valid;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.bind.annotation.*;

import java.util.HashMap;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/orders")
public class OrderController {

    @Autowired
    private OrderService orderService;

    @Autowired
    private UserService userService;

    private String getAuthenticatedUsername() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        return auth.getName();
    }

    @PostMapping
    public ResponseEntity<?> checkout(@Valid @RequestBody OrderRequest orderRequest) {
        String username = getAuthenticatedUsername();
        try {
            OrderDTO order = orderService.checkout(username, orderRequest);
            return ResponseEntity.ok(order);
        } catch (IllegalArgumentException | IllegalStateException e) {
            Map<String, String> error = new HashMap<>();
            error.put("error", e.getMessage());
            return ResponseEntity.badRequest().body(error);
        } catch (Exception e) {
            Map<String, String> error = new HashMap<>();
            error.put("error", "An error occurred during checkout: " + e.getMessage());
            return ResponseEntity.internalServerError().body(error);
        }
    }

    @GetMapping
    public ResponseEntity<List<OrderDTO>> getOrderHistory() {
        String username = getAuthenticatedUsername();
        return ResponseEntity.ok(orderService.getOrderHistory(username));
    }

    @GetMapping("/{id}")
    public ResponseEntity<?> getOrderDetails(@PathVariable Long id) {
        String username = getAuthenticatedUsername();
        try {
            User user = userService.getUserByUsername(username);
            OrderDTO order = orderService.getOrderDetails(id);

            // Allow the owner of the order OR an admin to view it
            if (!order.getUsername().equals(username) && !user.getRole().equals("ROLE_ADMIN")) {
                return ResponseEntity.status(HttpStatus.FORBIDDEN).body("Access Denied");
            }
            return ResponseEntity.ok(order);
        } catch (RuntimeException e) {
            return ResponseEntity.notFound().build();
        }
    }

    @GetMapping(value = "/{id}/invoice", produces = MediaType.TEXT_HTML_VALUE)
    public ResponseEntity<String> getInvoice(@PathVariable Long id) {
        String username = getAuthenticatedUsername();
        try {
            User user = userService.getUserByUsername(username);
            OrderDTO order = orderService.getOrderDetails(id);

            // Allow the owner of the order OR an admin to view it
            if (!order.getUsername().equals(username) && !user.getRole().equals("ROLE_ADMIN")) {
                return ResponseEntity.status(HttpStatus.FORBIDDEN).body("<h1>Access Denied</h1>");
            }

            StringBuilder itemsHtml = new StringBuilder();
            for (OrderItemDTO item : order.getItems()) {
                itemsHtml.append(String.format("""
                    <tr>
                        <td>
                            <div class="item-name">%s</div>
                            <div class="item-brand">%s</div>
                        </td>
                        <td class="align-center">%d</td>
                        <td class="align-right">$%s</td>
                        <td class="align-right">$%s</td>
                    </tr>
                    """, 
                    item.getProductName(), 
                    item.getProductBrand(), 
                    item.getQuantity(), 
                    item.getPrice().setScale(2).toString(),
                    item.getPrice().multiply(java.math.BigDecimal.valueOf(item.getQuantity())).setScale(2).toString()
                ));
            }

            // Calculate included tax (8%) and subtotal
            java.math.BigDecimal tax = order.getTotalAmount()
                    .multiply(java.math.BigDecimal.valueOf(0.08))
                    .divide(java.math.BigDecimal.valueOf(1.08), 2, java.math.RoundingMode.HALF_UP);
            java.math.BigDecimal subtotal = order.getTotalAmount().subtract(tax);

            // Get payment status stamp info
            String stampText = "PENDING";
            String stampClass = "pending-stamp";
            if (order.getPaymentStatus() != null && order.getPaymentStatus().equalsIgnoreCase("COMPLETED")) {
                stampText = "PAID";
                stampClass = "paid-stamp";
            }

            String invoicePage = String.format("""
                <!DOCTYPE html>
                <html lang="en">
                <head>
                    <meta charset="UTF-8">
                    <title>Invoice - %s</title>
                    <link href="https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700&family=Playfair+Display:ital,wght@0,600;1,600&display=swap" rel="stylesheet">
                    <style>
                        :root {
                            --primary: #18181b;
                            --accent: #aa7c11;
                            --accent-light: #fdfaf2;
                            --text-main: #27272a;
                            --text-muted: #71717a;
                            --border-light: #e4e4e7;
                        }
                        body {
                            background-color: #f4f4f5;
                            color: var(--text-main);
                            font-family: 'Inter', sans-serif;
                            margin: 0;
                            padding: 40px 20px;
                            -webkit-print-color-adjust: exact;
                            print-color-adjust: exact;
                        }
                        .invoice-container {
                            max-width: 850px;
                            margin: 0 auto;
                            background: #ffffff;
                            border-radius: 16px;
                            padding: 50px;
                            box-shadow: 0 10px 25px rgba(0,0,0,0.05);
                            border: 1px solid var(--border-light);
                            position: relative;
                            overflow: hidden;
                        }
                        .invoice-container::before {
                            content: '';
                            position: absolute;
                            top: 0;
                            left: 0;
                            width: 100%%;
                            height: 6px;
                            background: linear-gradient(90deg, #d4af37 0%%, #aa7c11 50%%, #d4af37 100%%);
                        }
                        .header {
                            display: flex;
                            justify-content: space-between;
                            align-items: flex-start;
                            margin-bottom: 40px;
                        }
                        .logo-section {
                            display: flex;
                            flex-direction: column;
                        }
                        .logo-title {
                            font-family: 'Playfair Display', serif;
                            font-size: 32px;
                            font-weight: 600;
                            color: var(--primary);
                            letter-spacing: 1px;
                            text-transform: uppercase;
                        }
                        .logo-subtitle {
                            font-size: 11px;
                            letter-spacing: 3px;
                            color: var(--accent);
                            text-transform: uppercase;
                            margin-top: 4px;
                            font-weight: 600;
                        }
                        .company-address {
                            margin-top: 15px;
                            font-size: 13px;
                            color: var(--text-muted);
                            line-height: 1.5;
                        }
                        .invoice-meta {
                            text-align: right;
                        }
                        .invoice-title {
                            font-size: 36px;
                            font-weight: 300;
                            color: var(--primary);
                            margin: 0 0 10px 0;
                            letter-spacing: -0.02em;
                        }
                        .meta-grid {
                            display: grid;
                            grid-template-columns: auto auto;
                            gap: 6px 16px;
                            font-size: 13px;
                            justify-content: end;
                        }
                        .meta-label {
                            color: var(--text-muted);
                            text-align: right;
                        }
                        .meta-value {
                            font-weight: 600;
                            color: var(--primary);
                            text-align: left;
                        }
                        .divider {
                            height: 1px;
                            background-color: var(--border-light);
                            margin: 30px 0;
                        }
                        .address-section {
                            display: grid;
                            grid-template-columns: 1fr 1fr;
                            gap: 40px;
                            margin-bottom: 40px;
                        }
                        .address-box h3 {
                            font-size: 12px;
                            text-transform: uppercase;
                            letter-spacing: 1px;
                            color: var(--accent);
                            margin-bottom: 12px;
                            border-bottom: 1px solid var(--border-light);
                            padding-bottom: 6px;
                        }
                        .address-box p {
                            margin: 4px 0;
                            font-size: 14px;
                            line-height: 1.5;
                            color: var(--text-main);
                        }
                        .address-box .name {
                            font-weight: 600;
                            font-size: 15px;
                        }
                        table {
                            width: 100%%;
                            border-collapse: collapse;
                            margin-bottom: 30px;
                        }
                        th {
                            background-color: #f8fafc;
                            color: var(--primary);
                            font-size: 12px;
                            font-weight: 600;
                            text-transform: uppercase;
                            letter-spacing: 0.5px;
                            padding: 14px 16px;
                            border-bottom: 2px solid var(--border-light);
                        }
                        td {
                            padding: 16px;
                            border-bottom: 1px solid var(--border-light);
                            font-size: 14px;
                            color: var(--text-main);
                        }
                        .item-name {
                            font-weight: 600;
                            color: var(--primary);
                        }
                        .item-brand {
                            font-size: 11px;
                            color: var(--accent);
                            text-transform: uppercase;
                            font-weight: 600;
                            margin-top: 4px;
                        }
                        .align-center {
                            text-align: center;
                        }
                        .align-right {
                            text-align: right;
                        }
                        .summary-wrapper {
                            display: flex;
                            justify-content: space-between;
                            align-items: flex-start;
                            margin-top: 20px;
                        }
                        .payment-notes {
                            max-width: 450px;
                            font-size: 13px;
                            line-height: 1.6;
                        }
                        .payment-method-box {
                            background-color: var(--accent-light);
                            border: 1px solid rgba(170, 124, 17, 0.15);
                            padding: 16px;
                            border-radius: 8px;
                            margin-top: 10px;
                        }
                        .payment-method-box strong {
                            color: var(--accent);
                        }
                        .calculations-box {
                            width: 280px;
                            display: grid;
                            grid-template-columns: 1fr 1fr;
                            gap: 10px;
                            font-size: 14px;
                        }
                        .calc-label {
                            color: var(--text-muted);
                            text-align: right;
                        }
                        .calc-val {
                            text-align: right;
                            font-weight: 600;
                        }
                        .grand-total-row {
                            grid-column: 1 / -1;
                            height: 1px;
                            background-color: var(--border-light);
                            margin: 6px 0;
                        }
                        .grand-total-label {
                            font-size: 18px;
                            font-weight: 700;
                            color: var(--primary);
                            text-align: right;
                            align-self: center;
                        }
                        .grand-total-val {
                            font-size: 22px;
                            font-weight: 700;
                            color: var(--accent);
                            text-align: right;
                        }
                        .paid-stamp {
                            position: absolute;
                            top: 140px;
                            left: 50%%;
                            transform: rotate(-12deg) translateX(-50%%);
                            border: 3px dashed #10b981;
                            color: #10b981;
                            text-transform: uppercase;
                            font-size: 20px;
                            font-weight: 800;
                            padding: 10px 20px;
                            border-radius: 8px;
                            letter-spacing: 2px;
                            opacity: 0.85;
                            background-color: rgba(255,255,255,0.9);
                            pointer-events: none;
                            display: inline-block;
                        }
                        .pending-stamp {
                            position: absolute;
                            top: 140px;
                            left: 50%%;
                            transform: rotate(-12deg) translateX(-50%%);
                            border: 3px dashed #f59e0b;
                            color: #f59e0b;
                            text-transform: uppercase;
                            font-size: 20px;
                            font-weight: 800;
                            padding: 10px 20px;
                            border-radius: 8px;
                            letter-spacing: 2px;
                            opacity: 0.85;
                            background-color: rgba(255,255,255,0.9);
                            pointer-events: none;
                            display: inline-block;
                        }
                        .footer {
                            margin-top: 60px;
                            text-align: center;
                            font-size: 12px;
                            color: var(--text-muted);
                            line-height: 1.6;
                            border-top: 1px solid var(--border-light);
                            padding-top: 20px;
                        }
                        .action-panel {
                            max-width: 850px;
                            margin: 0 auto 20px auto;
                            display: flex;
                            justify-content: space-between;
                            align-items: center;
                        }
                        .print-btn {
                            background-color: var(--primary);
                            color: #ffffff;
                            border: none;
                            padding: 12px 24px;
                            font-weight: 600;
                            font-size: 14px;
                            border-radius: 6px;
                            cursor: pointer;
                            transition: all 0.2s ease;
                            text-decoration: none;
                            display: flex;
                            align-items: center;
                        }
                        .print-btn:hover {
                            background-color: var(--accent);
                            transform: translateY(-1px);
                        }
                        @media print {
                            body {
                                background-color: #ffffff;
                                padding: 0;
                            }
                            .invoice-container {
                                box-shadow: none;
                                border: none;
                                padding: 0;
                            }
                            .action-panel {
                                display: none;
                            }
                        }
                    </style>
                </head>
                <body>
                    <div class="action-panel">
                        <span style="font-size: 14px; color: var(--text-muted);">TIMEVO STORE &bull; INVOICE RECEIPT</span>
                        <button class="print-btn" onclick="window.print()">Print Invoice</button>
                    </div>
                    
                    <div class="invoice-container">
                        <!-- Verification Status Stamp -->
                        <div class="%s">%s</div>
                        
                        <div class="header">
                            <div class="logo-section">
                                <div class="logo-title">TIMEVO</div>
                                <div class="logo-subtitle">Luxury Horology Boutique</div>
                                <div class="company-address">
                                    742 Evergreen Terrace<br>
                                    Springfield, OR 97477<br>
                                    support@timevo.com
                                </div>
                            </div>
                            <div class="invoice-meta">
                                <h1 class="invoice-title">INVOICE</h1>
                                <div class="meta-grid">
                                    <div class="meta-label">Invoice No:</div>
                                    <div class="meta-value">INV-%s</div>
                                    <div class="meta-label">Order Ref:</div>
                                    <div class="meta-value">%s</div>
                                    <div class="meta-label">Date:</div>
                                    <div class="meta-value">%s</div>
                                    <div class="meta-label">Payment Terms:</div>
                                    <div class="meta-value">Due on Receipt</div>
                                </div>
                            </div>
                        </div>
                        
                        <div class="divider"></div>
                        
                        <div class="address-section">
                            <div class="address-box">
                                <h3>Billed To</h3>
                                <p class="name">%s</p>
                                <p>Phone: %s</p>
                            </div>
                            <div class="address-box">
                                <h3>Shipping Destination</h3>
                                <p class="name">%s</p>
                                <p>%s</p>
                            </div>
                        </div>
                        
                        <table>
                            <thead>
                                <tr>
                                    <th style="text-align: left; width: 45%%;">Item Description</th>
                                    <th class="align-center" style="width: 15%%;">Quantity</th>
                                    <th class="align-right" style="width: 20%%;">Unit Price</th>
                                    <th class="align-right" style="width: 20%%;">Amount</th>
                                </tr>
                            </thead>
                            <tbody>
                                %s
                            </tbody>
                        </table>
                        
                        <div class="summary-wrapper">
                            <div class="payment-notes">
                                <h4 style="margin: 0 0 6px 0; color: var(--primary);">Payment Information</h4>
                                <p style="margin: 0; color: var(--text-muted);">
                                    All transactions are secured with industry-standard 256-bit encryption. Returns of unworn luxury timepieces are accepted within 14 days of receipt.
                                </p>
                                <div class="payment-method-box">
                                    Payment Method: <strong>%s</strong> &bull; Status: <strong>%s</strong>
                                </div>
                            </div>
                            
                            <div class="calculations-box">
                                <div class="calc-label">Subtotal:</div>
                                <div class="calc-val">$%s</div>
                                <div class="calc-label">VAT/GST (8%% Incl.):</div>
                                <div class="calc-val">$%s</div>
                                <div class="calc-label">Shipping:</div>
                                <div class="calc-val" style="color: #10b981;">FREE</div>
                                <div class="grand-total-row"></div>
                                <div class="grand-total-label">Grand Total:</div>
                                <div class="grand-total-val">$%s</div>
                            </div>
                        </div>
                        
                        <div class="footer">
                            TIMEVO STORE &bull; Luxury Horology Boutique &bull; support@timevo.com<br>
                            Thank you for your patronage. It is our absolute pleasure to serve you.
                        </div>
                    </div>
                </body>
                </html>
                """,
                order.getOrderNumber(),
                stampClass,
                stampText,
                order.getOrderNumber(),
                order.getOrderNumber(),
                order.getCreatedAt().toString().replace("T", " ").substring(0, 19),
                order.getCustomerName(),
                order.getPhone(),
                order.getCustomerName(),
                order.getShippingAddress(),
                itemsHtml.toString(),
                order.getPaymentMethod(),
                order.getPaymentStatus(),
                subtotal.setScale(2).toString(),
                tax.setScale(2).toString(),
                order.getTotalAmount().setScale(2).toString()
            );

            HttpHeaders headers = new HttpHeaders();
            headers.add(HttpHeaders.CONTENT_DISPOSITION, "inline; filename=invoice-" + order.getOrderNumber() + ".html");
            return new ResponseEntity<>(invoicePage, headers, HttpStatus.OK);
        } catch (RuntimeException e) {
            return ResponseEntity.status(404).body("<h1>Invoice Not Found</h1>");
        }
    }
}
