var OrderStatus;
(function (OrderStatus) {
    OrderStatus["REQUESTED"] = "Solicitado por el cliente";
    OrderStatus["TAKEN"] = "Recogido por el mesero";
    OrderStatus["PREPARED"] = "Elaborado en cocina";
    OrderStatus["SERVED"] = "Servido al cliente";
    OrderStatus["BILL_REQUESTED"] = "Cuenta solicitada";
    OrderStatus["TOTAL_CALCULATED"] = "Total calculado en caja";
    OrderStatus["PAID"] = "Pagado";
})(OrderStatus || (OrderStatus = {}));
var CustomList = /** @class */ (function () {
    function CustomList() {
        this.items = [];
    }
    CustomList.prototype.add = function (item) {
        this.items.push(item);
    };
    CustomList.prototype.getAll = function () {
        return this.items.slice();
    };
    CustomList.prototype.clear = function () {
        this.items = [];
    };
    CustomList.prototype.removeBy = function (predicate) {
        this.items = this.items.filter(function (item) {
            return !predicate(item);
        });
    };
    CustomList.prototype.findBy = function (predicate) {
        for (var i = 0; i < this.items.length; i++) {
            if (predicate(this.items[i])) {
                return this.items[i];
            }
        }
        return undefined;
    };
    return CustomList;
}());
var RestaurantApp = /** @class */ (function () {
    function RestaurantApp() {
        this.menu = new CustomList();
        this.cart = new CustomList();
        this.activeOrders = new CustomList();
        this.historyOrders = new CustomList();
        this.eventLog = new CustomList();
        this.nextOrderId = 1;
        this.loadMenu();
        this.bindEvents();
        this.renderAll();
    }
    RestaurantApp.prototype.getElement = function (id) {
        return document.getElementById(id);
    };
    RestaurantApp.prototype.loadMenu = function () {
        var products = [
            { id: 1, name: "Hamburguesa", price: 18000 },
            { id: 2, name: "Pizza personal", price: 22000 },
            { id: 3, name: "Gaseosa", price: 5000 },
            { id: 4, name: "Papas fritas", price: 8000 },
            { id: 5, name: "Jugo natural", price: 7000 }
        ];
        for (var i = 0; i < products.length; i++) {
            this.menu.add(products[i]);
        }
    };
    RestaurantApp.prototype.bindEvents = function () {
        var _this = this;
        this.getElement("createOrderBtn").addEventListener("click", function () {
            _this.createOrder();
        });
        this.getElement("menuList").addEventListener("click", function (event) {
            var target = event.target;
            if (target.classList.contains("add-btn")) {
                var productId = Number(target.getAttribute("data-id"));
                _this.addProductToCart(productId);
            }
        });
        this.getElement("cartList").addEventListener("click", function (event) {
            var target = event.target;
            if (target.classList.contains("remove-btn")) {
                var productId = Number(target.getAttribute("data-id"));
                _this.removeProductFromCart(productId);
            }
        });
        this.getElement("activeOrders").addEventListener("click", function (event) {
            var target = event.target;
            if (target.classList.contains("action-btn")) {
                var orderId = Number(target.getAttribute("data-id"));
                _this.advanceOrder(orderId);
            }
        });
    };
    RestaurantApp.prototype.addProductToCart = function (productId) {
        var products = this.menu.getAll();
        var product = undefined;
        for (var i = 0; i < products.length; i++) {
            if (products[i].id === productId) {
                product = products[i];
                break;
            }
        }
        if (!product) {
            return;
        }
        var existingItem = this.cart.findBy(function (item) { return item.product.id === productId; });
        if (existingItem) {
            existingItem.quantity += 1;
        }
        else {
            this.cart.add({
                product: product,
                quantity: 1
            });
        }
        this.renderCart();
    };
    RestaurantApp.prototype.removeProductFromCart = function (productId) {
        var existingItem = this.cart.findBy(function (item) { return item.product.id === productId; });
        if (!existingItem) {
            return;
        }
        if (existingItem.quantity > 1) {
            existingItem.quantity -= 1;
        }
        else {
            this.cart.removeBy(function (item) { return item.product.id === productId; });
        }
        this.renderCart();
    };
    RestaurantApp.prototype.createOrder = function () {
        var customerName = this.getElement("customerName").value.trim();
        var tableNumber = Number(this.getElement("tableNumber").value);
        var cartItems = this.cart.getAll();
        if (customerName === "" || tableNumber <= 0) {
            alert("Ingrese el nombre del cliente y el número de mesa.");
            return;
        }
        if (cartItems.length === 0) {
            alert("Agregue al menos un producto al carrito.");
            return;
        }
        var newOrder = {
            id: this.nextOrderId++,
            customerName: customerName,
            tableNumber: tableNumber,
            items: cartItems.map(function (item) { return ({
                product: item.product,
                quantity: item.quantity
            }); }),
            total: this.calculateTotal(cartItems),
            status: OrderStatus.REQUESTED
        };
        this.activeOrders.add(newOrder);
        this.eventLog.add("Pedido #" +
            newOrder.id +
            ": el cliente " +
            newOrder.customerName +
            " solicitó su pedido en la mesa " +
            newOrder.tableNumber +
            ".");
        this.cart.clear();
        this.getElement("customerName").value = "";
        this.getElement("tableNumber").value = "";
        this.renderAll();
    };
    RestaurantApp.prototype.calculateTotal = function (items) {
        var total = 0;
        for (var i = 0; i < items.length; i++) {
            total += items[i].product.price * items[i].quantity;
        }
        return total;
    };
    RestaurantApp.prototype.advanceOrder = function (orderId) {
        var order = this.activeOrders.findBy(function (item) { return item.id === orderId; });
        if (!order) {
            return;
        }
        switch (order.status) {
            case OrderStatus.REQUESTED:
                order.status = OrderStatus.TAKEN;
                this.eventLog.add("Pedido #" + order.id + ": el mesero recogió el pedido.");
                break;
            case OrderStatus.TAKEN:
                order.status = OrderStatus.PREPARED;
                this.eventLog.add("Pedido #" + order.id + ": la cocina elaboró el pedido.");
                break;
            case OrderStatus.PREPARED:
                order.status = OrderStatus.SERVED;
                this.eventLog.add("Pedido #" + order.id + ": el mesero sirvió el pedido.");
                break;
            case OrderStatus.SERVED:
                order.status = OrderStatus.BILL_REQUESTED;
                this.eventLog.add("Pedido #" + order.id + ": el cliente solicitó la cuenta.");
                break;
            case OrderStatus.BILL_REQUESTED:
                order.status = OrderStatus.TOTAL_CALCULATED;
                this.eventLog.add("Pedido #" + order.id + ": la caja calculó el total de $" + order.total + ".");
                break;
            case OrderStatus.TOTAL_CALCULATED:
                order.status = OrderStatus.PAID;
                this.eventLog.add("Pedido #" + order.id + ": el cliente pagó el pedido.");
                this.historyOrders.add({
                    id: order.id,
                    customerName: order.customerName,
                    tableNumber: order.tableNumber,
                    items: order.items.slice(),
                    total: order.total,
                    status: order.status
                });
                this.activeOrders.removeBy(function (item) { return item.id === order.id; });
                break;
            default:
                break;
        }
        this.renderAll();
    };
    RestaurantApp.prototype.getNextActionText = function (status) {
        switch (status) {
            case OrderStatus.REQUESTED:
                return "Recoger pedido";
            case OrderStatus.TAKEN:
                return "Elaborar pedido";
            case OrderStatus.PREPARED:
                return "Servir pedido";
            case OrderStatus.SERVED:
                return "Solicitar cuenta";
            case OrderStatus.BILL_REQUESTED:
                return "Calcular total";
            case OrderStatus.TOTAL_CALCULATED:
                return "Pagar pedido";
            default:
                return "Finalizado";
        }
    };
    RestaurantApp.prototype.renderMenu = function () {
        var container = this.getElement("menuList");
        var products = this.menu.getAll();
        var html = "";
        for (var i = 0; i < products.length; i++) {
            html +=
                '<div class="menu-item">' +
                    '<div class="menu-item-info">' +
                    "<h4>" +
                    products[i].name +
                    "</h4>" +
                    "<p>Precio: $" +
                    products[i].price +
                    "</p>" +
                    "</div>" +
                    '<button class="action-btn add-btn" data-id="' +
                    products[i].id +
                    '">Agregar</button>' +
                    "</div>";
        }
        container.innerHTML = html;
    };
    RestaurantApp.prototype.renderCart = function () {
        var container = this.getElement("cartList");
        var totalElement = this.getElement("cartTotal");
        var cartItems = this.cart.getAll();
        if (cartItems.length === 0) {
            container.innerHTML = '<p class="empty">No hay productos en el carrito.</p>';
            totalElement.textContent = "$0";
            return;
        }
        var html = "";
        for (var i = 0; i < cartItems.length; i++) {
            html +=
                '<div class="cart-item">' +
                    "<div>" +
                    "<h4>" +
                    cartItems[i].product.name +
                    "</h4>" +
                    "<p>Cantidad: " +
                    cartItems[i].quantity +
                    "</p>" +
                    "<p>Subtotal: $" +
                    cartItems[i].product.price * cartItems[i].quantity +
                    "</p>" +
                    "</div>" +
                    '<button class="remove-btn" data-id="' +
                    cartItems[i].product.id +
                    '">Quitar</button>' +
                    "</div>";
        }
        container.innerHTML = html;
        totalElement.textContent = "$" + this.calculateTotal(cartItems);
    };
    RestaurantApp.prototype.getStatusIndex = function (status) {
        switch (status) {
            case OrderStatus.REQUESTED:
                return 0;
            case OrderStatus.TAKEN:
                return 1;
            case OrderStatus.PREPARED:
                return 2;
            case OrderStatus.SERVED:
                return 3;
            case OrderStatus.BILL_REQUESTED:
                return 4;
            case OrderStatus.TOTAL_CALCULATED:
                return 5;
            case OrderStatus.PAID:
                return 6;
            default:
                return 0;
        }
    };
    RestaurantApp.prototype.renderStatusFlow = function (status) {
        var currentIndex = this.getStatusIndex(status);
        var labels = [
            "Solicitado",
            "Recogido",
            "Elaborado",
            "Servido",
            "Cuenta",
            "Total",
            "Pagado"
        ];
        var html = '<div class="status-flow">';
        for (var i = 0; i < labels.length; i++) {
            var className = "step";
            if (i < currentIndex) {
                className += " done";
            }
            else if (i === currentIndex) {
                className += " active";
            }
            html +=
                '<div class="' + className + '">' +
                    '<div class="step-number">' + (i + 1) + '</div>' +
                    '<div class="step-label">' + labels[i] + '</div>' +
                    '</div>';
            if (i < labels.length - 1) {
                var lineClass = "step-line";
                if (i < currentIndex) {
                    lineClass += " done";
                }
                html += '<div class="' + lineClass + '"></div>';
            }
        }
        html += "</div>";
        return html;
    };
    RestaurantApp.prototype.renderActiveOrders = function () {
        var container = this.getElement("activeOrders");
        var orders = this.activeOrders.getAll();
        if (orders.length === 0) {
            container.innerHTML = '<p class="empty">No hay pedidos activos.</p>';
            return;
        }
        var html = "";
        for (var i = 0; i < orders.length; i++) {
            var itemsHtml = "";
            for (var j = 0; j < orders[i].items.length; j++) {
                itemsHtml +=
                    "<li>" +
                        orders[i].items[j].product.name +
                        " x" +
                        orders[i].items[j].quantity +
                        "</li>";
            }
            html +=
                '<div class="order-card">' +
                    "<h4>Pedido #" + orders[i].id + "</h4>" +
                    "<p><strong>Cliente:</strong> " + orders[i].customerName + "</p>" +
                    "<p><strong>Mesa:</strong> " + orders[i].tableNumber + "</p>" +
                    '<div class="status-badge">Estado actual: ' + orders[i].status + "</div>" +
                    this.renderStatusFlow(orders[i].status) +
                    "<p><strong>Total:</strong> $" + orders[i].total + "</p>" +
                    "<p><strong>Productos:</strong></p>" +
                    '<ul class="order-products">' + itemsHtml + "</ul>" +
                    '<button class="action-btn" data-id="' + orders[i].id + '">' +
                    this.getNextActionText(orders[i].status) +
                    "</button>" +
                    "</div>";
        }
        container.innerHTML = html;
    };
    RestaurantApp.prototype.renderHistory = function () {
        var container = this.getElement("historyOrders");
        var orders = this.historyOrders.getAll();
        if (orders.length === 0) {
            container.innerHTML = '<p class="empty">No hay pedidos finalizados.</p>';
            return;
        }
        var html = "";
        for (var i = 0; i < orders.length; i++) {
            var itemsHtml = "";
            for (var j = 0; j < orders[i].items.length; j++) {
                itemsHtml +=
                    "<li>" +
                        orders[i].items[j].product.name +
                        " x" +
                        orders[i].items[j].quantity +
                        "</li>";
            }
            html +=
                '<div class="order-card">' +
                    "<h4>Pedido #" + orders[i].id + "</h4>" +
                    "<p><strong>Cliente:</strong> " + orders[i].customerName + "</p>" +
                    "<p><strong>Mesa:</strong> " + orders[i].tableNumber + "</p>" +
                    '<div class="status-badge">Estado final: ' + orders[i].status + "</div>" +
                    this.renderStatusFlow(orders[i].status) +
                    "<p><strong>Total pagado:</strong> $" + orders[i].total + "</p>" +
                    "<p><strong>Productos:</strong></p>" +
                    '<ul class="order-products">' + itemsHtml + "</ul>" +
                    "</div>";
        }
        container.innerHTML = html;
    };
    RestaurantApp.prototype.renderLog = function () {
        var container = this.getElement("eventLog");
        var events = this.eventLog.getAll();
        if (events.length === 0) {
            container.innerHTML = '<li class="empty">No hay eventos registrados.</li>';
            return;
        }
        var html = "";
        for (var i = events.length - 1; i >= 0; i--) {
            html += "<li>" + events[i] + "</li>";
        }
        container.innerHTML = html;
    };
    RestaurantApp.prototype.renderAll = function () {
        this.renderMenu();
        this.renderCart();
        this.renderActiveOrders();
        this.renderHistory();
        this.renderLog();
    };
    return RestaurantApp;
}());
window.addEventListener("DOMContentLoaded", function () {
    new RestaurantApp();
});
