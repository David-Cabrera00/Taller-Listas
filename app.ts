interface Product {
  id: number;
  name: string;
  price: number;
}

interface OrderItem {
  product: Product;
  quantity: number;
}

enum OrderStatus {
  REQUESTED = "Solicitado por el cliente",
  TAKEN = "Recogido por el mesero",
  PREPARED = "Elaborado en cocina",
  SERVED = "Servido al cliente",
  BILL_REQUESTED = "Cuenta solicitada",
  TOTAL_CALCULATED = "Total calculado en caja",
  PAID = "Pagado"
}

interface Order {
  id: number;
  customerName: string;
  tableNumber: number;
  items: OrderItem[];
  total: number;
  status: OrderStatus;
}

class CustomList<T> {
  private items: T[] = [];

  public add(item: T): void {
    this.items.push(item);
  }

  public getAll(): T[] {
    return this.items.slice();
  }

  public clear(): void {
    this.items = [];
  }

  public removeBy(predicate: (item: T) => boolean): void {
    this.items = this.items.filter(function (item) {
      return !predicate(item);
    });
  }

  public findBy(predicate: (item: T) => boolean): T | undefined {
    for (let i = 0; i < this.items.length; i++) {
      if (predicate(this.items[i])) {
        return this.items[i];
      }
    }
    return undefined;
  }
}

class RestaurantApp {
  private menu: CustomList<Product> = new CustomList<Product>();
  private cart: CustomList<OrderItem> = new CustomList<OrderItem>();
  private activeOrders: CustomList<Order> = new CustomList<Order>();
  private historyOrders: CustomList<Order> = new CustomList<Order>();
  private eventLog: CustomList<string> = new CustomList<string>();
  private nextOrderId: number = 1;

  constructor() {
    this.loadMenu();
    this.bindEvents();
    this.renderAll();
  }

  private getElement<T extends HTMLElement>(id: string): T {
    return document.getElementById(id) as T;
  }

  private loadMenu(): void {
    const products: Product[] = [
      { id: 1, name: "Hamburguesa", price: 18000 },
      { id: 2, name: "Pizza personal", price: 22000 },
      { id: 3, name: "Gaseosa", price: 5000 },
      { id: 4, name: "Papas fritas", price: 8000 },
      { id: 5, name: "Jugo natural", price: 7000 }
    ];

    for (let i = 0; i < products.length; i++) {
      this.menu.add(products[i]);
    }
  }

  private bindEvents(): void {
    this.getElement<HTMLButtonElement>("createOrderBtn").addEventListener("click", () => {
      this.createOrder();
    });

    this.getElement<HTMLDivElement>("menuList").addEventListener("click", (event) => {
      const target = event.target as HTMLElement;
      if (target.classList.contains("add-btn")) {
        const productId = Number(target.getAttribute("data-id"));
        this.addProductToCart(productId);
      }
    });

    this.getElement<HTMLDivElement>("cartList").addEventListener("click", (event) => {
      const target = event.target as HTMLElement;
      if (target.classList.contains("remove-btn")) {
        const productId = Number(target.getAttribute("data-id"));
        this.removeProductFromCart(productId);
      }
    });

    this.getElement<HTMLDivElement>("activeOrders").addEventListener("click", (event) => {
      const target = event.target as HTMLElement;
      if (target.classList.contains("action-btn")) {
        const orderId = Number(target.getAttribute("data-id"));
        this.advanceOrder(orderId);
      }
    });
  }

  private addProductToCart(productId: number): void {
    const products = this.menu.getAll();
    let product: Product | undefined = undefined;

    for (let i = 0; i < products.length; i++) {
      if (products[i].id === productId) {
        product = products[i];
        break;
      }
    }

    if (!product) {
      return;
    }

    const existingItem = this.cart.findBy((item) => item.product.id === productId);

    if (existingItem) {
      existingItem.quantity += 1;
    } else {
      this.cart.add({
        product: product,
        quantity: 1
      });
    }

    this.renderCart();
  }

  private removeProductFromCart(productId: number): void {
    const existingItem = this.cart.findBy((item) => item.product.id === productId);

    if (!existingItem) {
      return;
    }

    if (existingItem.quantity > 1) {
      existingItem.quantity -= 1;
    } else {
      this.cart.removeBy((item) => item.product.id === productId);
    }

    this.renderCart();
  }

  private createOrder(): void {
    const customerName = this.getElement<HTMLInputElement>("customerName").value.trim();
    const tableNumber = Number(this.getElement<HTMLInputElement>("tableNumber").value);
    const cartItems = this.cart.getAll();

    if (customerName === "" || tableNumber <= 0) {
      alert("Ingrese el nombre del cliente y el número de mesa.");
      return;
    }

    if (cartItems.length === 0) {
      alert("Agregue al menos un producto al carrito.");
      return;
    }

    const newOrder: Order = {
      id: this.nextOrderId++,
      customerName: customerName,
      tableNumber: tableNumber,
      items: cartItems.map((item) => ({
        product: item.product,
        quantity: item.quantity
      })),
      total: this.calculateTotal(cartItems),
      status: OrderStatus.REQUESTED
    };

    this.activeOrders.add(newOrder);
    this.eventLog.add(
      "Pedido #" +
        newOrder.id +
        ": el cliente " +
        newOrder.customerName +
        " solicitó su pedido en la mesa " +
        newOrder.tableNumber +
        "."
    );

    this.cart.clear();
    this.getElement<HTMLInputElement>("customerName").value = "";
    this.getElement<HTMLInputElement>("tableNumber").value = "";

    this.renderAll();
  }

  private calculateTotal(items: OrderItem[]): number {
    let total = 0;

    for (let i = 0; i < items.length; i++) {
      total += items[i].product.price * items[i].quantity;
    }

    return total;
  }

  private advanceOrder(orderId: number): void {
    const order = this.activeOrders.findBy((item) => item.id === orderId);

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
        this.eventLog.add(
          "Pedido #" + order.id + ": la caja calculó el total de $" + order.total + "."
        );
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
        this.activeOrders.removeBy((item) => item.id === order.id);
        break;

      default:
        break;
    }

    this.renderAll();
  }

  private getNextActionText(status: OrderStatus): string {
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
  }

  private renderMenu(): void {
    const container = this.getElement<HTMLDivElement>("menuList");
    const products = this.menu.getAll();
    let html = "";

    for (let i = 0; i < products.length; i++) {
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
  }

  private renderCart(): void {
    const container = this.getElement<HTMLDivElement>("cartList");
    const totalElement = this.getElement<HTMLSpanElement>("cartTotal");
    const cartItems = this.cart.getAll();

    if (cartItems.length === 0) {
      container.innerHTML = '<p class="empty">No hay productos en el carrito.</p>';
      totalElement.textContent = "$0";
      return;
    }

    let html = "";

    for (let i = 0; i < cartItems.length; i++) {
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
  }
private getStatusIndex(status: OrderStatus): number {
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
}

private renderStatusFlow(status: OrderStatus): string {
  const currentIndex = this.getStatusIndex(status);

  const labels = [
    "Solicitado",
    "Recogido",
    "Elaborado",
    "Servido",
    "Cuenta",
    "Total",
    "Pagado"
  ];

  let html = '<div class="status-flow">';

  for (let i = 0; i < labels.length; i++) {
    let className = "step";

    if (i < currentIndex) {
      className += " done";
    } else if (i === currentIndex) {
      className += " active";
    }

    html +=
      '<div class="' + className + '">' +
      '<div class="step-number">' + (i + 1) + '</div>' +
      '<div class="step-label">' + labels[i] + '</div>' +
      '</div>';

    if (i < labels.length - 1) {
      let lineClass = "step-line";
      if (i < currentIndex) {
        lineClass += " done";
      }

      html += '<div class="' + lineClass + '"></div>';
    }
  }

  html += "</div>";
  return html;
}
  private renderActiveOrders(): void {
  const container = this.getElement<HTMLDivElement>("activeOrders");
  const orders = this.activeOrders.getAll();

  if (orders.length === 0) {
    container.innerHTML = '<p class="empty">No hay pedidos activos.</p>';
    return;
  }

  let html = "";

  for (let i = 0; i < orders.length; i++) {
    let itemsHtml = "";

    for (let j = 0; j < orders[i].items.length; j++) {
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
}
 private renderHistory(): void {
  const container = this.getElement<HTMLDivElement>("historyOrders");
  const orders = this.historyOrders.getAll();

  if (orders.length === 0) {
    container.innerHTML = '<p class="empty">No hay pedidos finalizados.</p>';
    return;
  }

  let html = "";

  for (let i = 0; i < orders.length; i++) {
    let itemsHtml = "";

    for (let j = 0; j < orders[i].items.length; j++) {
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
}

  private renderLog(): void {
    const container = this.getElement<HTMLUListElement>("eventLog");
    const events = this.eventLog.getAll();

    if (events.length === 0) {
      container.innerHTML = '<li class="empty">No hay eventos registrados.</li>';
      return;
    }

    let html = "";

    for (let i = events.length - 1; i >= 0; i--) {
      html += "<li>" + events[i] + "</li>";
    }

    container.innerHTML = html;
  }

  private renderAll(): void {
    this.renderMenu();
    this.renderCart();
    this.renderActiveOrders();
    this.renderHistory();
    this.renderLog();
  }
}

window.addEventListener("DOMContentLoaded", function () {
  new RestaurantApp();
});