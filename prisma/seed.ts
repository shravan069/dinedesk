import { PrismaClient, type OrderStatus, type OrderType, type PaymentMethod } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

const PASSWORD = "Demo@1234";

function minutesAgo(minutes: number) {
  return new Date(Date.now() - minutes * 60 * 1000);
}

function todayAt(hours: number, minutes: number, dayOffset = 0) {
  const date = new Date();
  date.setDate(date.getDate() + dayOffset);
  date.setHours(hours, minutes, 0, 0);
  return date;
}

function orderNumber(sequence: number, dayOffset = 0) {
  const date = new Date();
  date.setDate(date.getDate() + dayOffset);
  const stamp = `${date.getFullYear()}${String(date.getMonth() + 1).padStart(2, "0")}${String(date.getDate()).padStart(2, "0")}`;
  return `DD-${stamp}-${String(sequence).padStart(3, "0")}`;
}

async function main() {
  await prisma.payment.deleteMany();
  await prisma.orderItem.deleteMany();
  await prisma.order.deleteMany();
  await prisma.reservation.deleteMany();
  await prisma.menuItem.deleteMany();
  await prisma.category.deleteMany();
  await prisma.diningTable.deleteMany();
  await prisma.user.deleteMany();

  const passwordHash = await bcrypt.hash(PASSWORD, 10);

  const [admin, chef, chefTwo, guest, guestTwo] = await Promise.all([
    prisma.user.create({
      data: {
        name: "Arjun Menon",
        email: "admin@dinedesk.dev",
        phone: "+91 44 4000 1234",
        role: "ADMIN",
        passwordHash,
      },
    }),
    prisma.user.create({
      data: {
        name: "Ravi Kumar",
        email: "kitchen@dinedesk.dev",
        phone: "+91 98400 22110",
        role: "KITCHEN",
        passwordHash,
      },
    }),
    prisma.user.create({
      data: {
        name: "Meera Iyer",
        email: "kitchen2@dinedesk.dev",
        phone: "+91 98400 22111",
        role: "KITCHEN",
        passwordHash,
      },
    }),
    prisma.user.create({
      data: {
        name: "Priya Nair",
        email: "customer@dinedesk.dev",
        phone: "+91 98400 55221",
        role: "CUSTOMER",
        passwordHash,
      },
    }),
    prisma.user.create({
      data: {
        name: "Karthik Subramanian",
        email: "karthik@dinedesk.dev",
        phone: "+91 98400 55222",
        role: "CUSTOMER",
        passwordHash,
      },
    }),
  ]);

  const categoryData = [
    { name: "Starters", slug: "starters", description: "Small plates to open the meal", sortOrder: 1 },
    { name: "From the Tandoor", slug: "tandoor", description: "Clay oven grills", sortOrder: 2 },
    { name: "Mains", slug: "mains", description: "Curries and rice bowls", sortOrder: 3 },
    { name: "Breads & Rice", slug: "breads-rice", description: "Fresh from the tandoor and the pot", sortOrder: 4 },
    { name: "Desserts", slug: "desserts", description: "Something sweet to finish", sortOrder: 5 },
    { name: "Beverages", slug: "beverages", description: "Chai, coffee and coolers", sortOrder: 6 },
  ];

  const categories: Record<string, string> = {};
  for (const category of categoryData) {
    const created = await prisma.category.create({ data: category });
    categories[category.slug] = created.id;
  }

  const menuData: {
    slug: string;
    name: string;
    description: string;
    price: number;
    prepMinutes: number;
    isVegetarian: boolean;
    isSpicy?: boolean;
    isAvailable?: boolean;
  }[] = [
    { slug: "starters", name: "Paneer Tikka", description: "Cottage cheese marinated in yoghurt and charred in the tandoor", price: 320, prepMinutes: 12, isVegetarian: true },
    { slug: "starters", name: "Chicken 65", description: "Crisp fried chicken tossed with curry leaves and dried chilli", price: 340, prepMinutes: 14, isVegetarian: false, isSpicy: true },
    { slug: "starters", name: "Vegetable Spring Rolls", description: "Crisp rolls stuffed with cabbage, carrot and beans, sweet chilli dip", price: 240, prepMinutes: 10, isVegetarian: true },
    { slug: "starters", name: "Chilli Mushroom", description: "Button mushrooms tossed in a sharp Indo-Chinese sauce", price: 280, prepMinutes: 12, isVegetarian: true, isSpicy: true },
    { slug: "starters", name: "Tandoori Prawns", description: "Tiger prawns with ginger, garlic and a squeeze of lime", price: 480, prepMinutes: 15, isVegetarian: false },
    { slug: "tandoor", name: "Murgh Malai Kebab", description: "Chicken thigh in cream, cheese and green cardamom", price: 420, prepMinutes: 18, isVegetarian: false },
    { slug: "tandoor", name: "Tandoori Chicken (Half)", description: "Overnight marinade, finished over charcoal", price: 380, prepMinutes: 22, isVegetarian: false },
    { slug: "tandoor", name: "Achari Paneer Tikka", description: "Paneer with pickling spices and mustard oil", price: 340, prepMinutes: 15, isVegetarian: true, isSpicy: true },
    { slug: "tandoor", name: "Mutton Seekh Kebab", description: "Minced mutton skewers with mint chutney", price: 440, prepMinutes: 20, isVegetarian: false },
    { slug: "mains", name: "Butter Chicken", description: "Tandoori chicken simmered in tomato, butter and cream", price: 420, prepMinutes: 18, isVegetarian: false },
    { slug: "mains", name: "Paneer Butter Masala", description: "Paneer in a silky tomato and cashew gravy", price: 360, prepMinutes: 15, isVegetarian: true },
    { slug: "mains", name: "Dal Makhani", description: "Black lentils slow cooked overnight with butter", price: 300, prepMinutes: 20, isVegetarian: true },
    { slug: "mains", name: "Chettinad Chicken Curry", description: "Peppery Tamil style curry with roasted coconut", price: 440, prepMinutes: 20, isVegetarian: false, isSpicy: true },
    { slug: "mains", name: "Malabar Fish Curry", description: "Seer fish in a coconut and tamarind gravy", price: 480, prepMinutes: 18, isVegetarian: false },
    { slug: "mains", name: "Palak Paneer", description: "Paneer cubes in a spinach gravy with garlic tempering", price: 340, prepMinutes: 15, isVegetarian: true },
    { slug: "mains", name: "Veg Biryani", description: "Basmati rice layered with vegetables, saffron and fried onion", price: 320, prepMinutes: 25, isVegetarian: true },
    { slug: "mains", name: "Chicken Biryani", description: "Dum cooked basmati with chicken, served with raita", price: 380, prepMinutes: 25, isVegetarian: false, isSpicy: true },
    { slug: "breads-rice", name: "Butter Naan", description: "Tandoor baked naan brushed with butter", price: 60, prepMinutes: 5, isVegetarian: true },
    { slug: "breads-rice", name: "Garlic Naan", description: "Naan with roasted garlic and coriander", price: 80, prepMinutes: 5, isVegetarian: true },
    { slug: "breads-rice", name: "Tandoori Roti", description: "Whole wheat roti straight from the tandoor", price: 40, prepMinutes: 5, isVegetarian: true },
    { slug: "breads-rice", name: "Jeera Rice", description: "Basmati rice tempered with cumin", price: 180, prepMinutes: 10, isVegetarian: true },
    { slug: "breads-rice", name: "Steamed Rice", description: "Plain basmati rice", price: 120, prepMinutes: 10, isVegetarian: true },
    { slug: "desserts", name: "Gulab Jamun (2 pcs)", description: "Warm milk dumplings in cardamom syrup", price: 140, prepMinutes: 5, isVegetarian: true },
    { slug: "desserts", name: "Rasmalai", description: "Poached cottage cheese discs in saffron milk", price: 160, prepMinutes: 5, isVegetarian: true },
    { slug: "desserts", name: "Chocolate Brownie", description: "Warm brownie with vanilla ice cream", price: 180, prepMinutes: 8, isVegetarian: true },
    { slug: "beverages", name: "Masala Chai", description: "Assam tea brewed with ginger and cardamom", price: 60, prepMinutes: 5, isVegetarian: true },
    { slug: "beverages", name: "Filter Coffee", description: "South Indian filter decoction with hot milk", price: 70, prepMinutes: 5, isVegetarian: true },
    { slug: "beverages", name: "Fresh Lime Soda", description: "Lime, soda and a pinch of salt", price: 90, prepMinutes: 4, isVegetarian: true },
    { slug: "beverages", name: "Mango Lassi", description: "Thick yoghurt blended with Alphonso mango", price: 120, prepMinutes: 5, isVegetarian: true },
    { slug: "beverages", name: "Cold Coffee", description: "Chilled coffee with milk and ice cream", price: 140, prepMinutes: 5, isVegetarian: true },
  ];

  const items: Record<string, { id: string; price: number }> = {};
  for (const item of menuData) {
    const created = await prisma.menuItem.create({
      data: {
        name: item.name,
        description: item.description,
        price: item.price,
        prepMinutes: item.prepMinutes,
        isVegetarian: item.isVegetarian,
        isSpicy: item.isSpicy ?? false,
        isAvailable: item.isAvailable ?? true,
        categoryId: categories[item.slug],
      },
    });
    items[item.name] = { id: created.id, price: Number(created.price) };
  }

  const tableData = [
    { label: "T1", seats: 2, zone: "Main Hall" },
    { label: "T2", seats: 2, zone: "Main Hall" },
    { label: "T3", seats: 4, zone: "Main Hall" },
    { label: "T4", seats: 4, zone: "Main Hall" },
    { label: "T5", seats: 6, zone: "Main Hall" },
    { label: "T6", seats: 2, zone: "Window" },
    { label: "T7", seats: 4, zone: "Window" },
    { label: "T8", seats: 4, zone: "Terrace" },
    { label: "T9", seats: 6, zone: "Terrace" },
    { label: "T10", seats: 8, zone: "Terrace" },
    { label: "T11", seats: 4, zone: "Terrace" },
    { label: "T12", seats: 2, zone: "Window" },
  ];

  const tables: Record<string, string> = {};
  for (const table of tableData) {
    const created = await prisma.diningTable.create({ data: table });
    tables[table.label] = created.id;
  }

  type SeedOrder = {
    sequence: number;
    dayOffset?: number;
    minutesAgo: number;
    status: OrderStatus;
    type: OrderType;
    table?: string;
    customer: string;
    phone?: string;
    userId?: string;
    notes?: string;
    payment: { method: PaymentMethod; paid: boolean };
    lines: { name: string; quantity: number }[];
  };

  const orderSeeds: SeedOrder[] = [
    {
      sequence: 3,
      minutesAgo: 4,
      status: "PLACED",
      type: "DINE_IN",
      table: "T4",
      customer: "Priya Nair",
      phone: "+91 98400 55221",
      userId: guest.id,
      notes: "One naan without butter",
      payment: { method: "UPI", paid: false },
      lines: [
        { name: "Butter Chicken", quantity: 1 },
        { name: "Garlic Naan", quantity: 2 },
        { name: "Mango Lassi", quantity: 2 },
      ],
    },
    {
      sequence: 2,
      minutesAgo: 9,
      status: "PLACED",
      type: "TAKEAWAY",
      customer: "Karthik Subramanian",
      phone: "+91 98400 55222",
      userId: guestTwo.id,
      payment: { method: "CASH", paid: false },
      lines: [
        { name: "Chicken Biryani", quantity: 2 },
        { name: "Fresh Lime Soda", quantity: 2 },
      ],
    },
    {
      sequence: 1,
      minutesAgo: 16,
      status: "PREPARING",
      type: "DINE_IN",
      table: "T7",
      customer: "Ananya Rao",
      phone: "+91 90031 44512",
      payment: { method: "CARD", paid: false },
      notes: "Allergy: peanuts",
      lines: [
        { name: "Paneer Tikka", quantity: 1 },
        { name: "Dal Makhani", quantity: 1 },
        { name: "Tandoori Roti", quantity: 3 },
        { name: "Masala Chai", quantity: 2 },
      ],
    },
    {
      sequence: 1,
      dayOffset: -0,
      minutesAgo: 24,
      status: "PREPARING",
      type: "DELIVERY",
      customer: "Rohit Verma",
      phone: "+91 99400 78123",
      payment: { method: "UPI", paid: true },
      lines: [
        { name: "Chettinad Chicken Curry", quantity: 1 },
        { name: "Steamed Rice", quantity: 2 },
      ],
    },
    {
      sequence: 1,
      minutesAgo: 31,
      status: "READY",
      type: "DINE_IN",
      table: "T2",
      customer: "Sneha Kulkarni",
      phone: "+91 98840 33210",
      payment: { method: "UPI", paid: false },
      lines: [
        { name: "Chilli Mushroom", quantity: 1 },
        { name: "Veg Biryani", quantity: 1 },
        { name: "Rasmalai", quantity: 2 },
      ],
    },
    {
      sequence: 1,
      minutesAgo: 52,
      status: "SERVED",
      type: "DINE_IN",
      table: "T9",
      customer: "Vikram Shah",
      phone: "+91 90000 12009",
      payment: { method: "CARD", paid: true },
      lines: [
        { name: "Tandoori Chicken (Half)", quantity: 1 },
        { name: "Butter Naan", quantity: 4 },
        { name: "Palak Paneer", quantity: 1 },
        { name: "Gulab Jamun (2 pcs)", quantity: 1 },
      ],
    },
    {
      sequence: 1,
      dayOffset: -1,
      minutesAgo: 60 * 26,
      status: "COMPLETED",
      type: "TAKEAWAY",
      customer: "Divya Menon",
      phone: "+91 98840 66112",
      payment: { method: "CASH", paid: true },
      lines: [
        { name: "Murgh Malai Kebab", quantity: 1 },
        { name: "Garlic Naan", quantity: 2 },
      ],
    },
    {
      sequence: 2,
      dayOffset: -1,
      minutesAgo: 60 * 27,
      status: "COMPLETED",
      type: "DINE_IN",
      table: "T1",
      customer: "Karthik Subramanian",
      phone: "+91 98400 55222",
      userId: guestTwo.id,
      payment: { method: "UPI", paid: true },
      lines: [
        { name: "Malabar Fish Curry", quantity: 1 },
        { name: "Jeera Rice", quantity: 1 },
        { name: "Filter Coffee", quantity: 2 },
      ],
    },
  ];

  const counters: Record<number, number> = {};

  for (const seed of orderSeeds) {
    const dayOffset = seed.dayOffset ?? 0;
    counters[dayOffset] = (counters[dayOffset] ?? 0) + 1;
    const placedAt = minutesAgo(seed.minutesAgo);
    const lines = seed.lines.map((line) => {
      const item = items[line.name];
      return {
        menuItemId: item.id,
        name: line.name,
        unitPrice: item.price,
        quantity: line.quantity,
        lineTotal: Math.round(item.price * line.quantity * 100) / 100,
      };
    });

    const subtotal = lines.reduce((sum, line) => sum + line.lineTotal, 0);
    const taxAmount = Math.round(subtotal * 0.05 * 100) / 100;
    const total = Math.round((subtotal + taxAmount) * 100) / 100;

    const status = seed.status;
    const acceptedAt = ["PREPARING", "READY", "SERVED", "COMPLETED"].includes(status)
      ? new Date(placedAt.getTime() + 2 * 60 * 1000)
      : null;
    const readyAt = ["READY", "SERVED", "COMPLETED"].includes(status)
      ? new Date(placedAt.getTime() + 16 * 60 * 1000)
      : null;
    const servedAt = ["SERVED", "COMPLETED"].includes(status)
      ? new Date(placedAt.getTime() + 24 * 60 * 1000)
      : null;
    const completedAt = status === "COMPLETED" ? new Date(placedAt.getTime() + 58 * 60 * 1000) : null;

    await prisma.order.create({
      data: {
        orderNumber: orderNumber(counters[dayOffset], dayOffset),
        userId: seed.userId ?? null,
        customerName: seed.customer,
        customerPhone: seed.phone ?? null,
        orderType: seed.type,
        tableId: seed.table ? tables[seed.table] : null,
        status,
        notes: seed.notes ?? null,
        subtotal,
        taxAmount,
        total,
        estimatedMinutes: 20,
        placedAt,
        acceptedAt,
        readyAt,
        servedAt,
        completedAt,
        items: { create: lines },
        payments: {
          create: {
            method: seed.payment.method,
            status: seed.payment.paid ? "PAID" : "PENDING",
            amount: total,
            paidAt: seed.payment.paid ? servedAt ?? placedAt : null,
            reference: seed.payment.paid ? `TXN${Math.floor(100000 + Math.random() * 899999)}` : null,
            recordedById: seed.payment.paid ? admin.id : null,
          },
        },
      },
    });
  }

  await prisma.diningTable.update({ where: { id: tables["T4"] }, data: { status: "OCCUPIED" } });
  await prisma.diningTable.update({ where: { id: tables["T7"] }, data: { status: "OCCUPIED" } });
  await prisma.diningTable.update({ where: { id: tables["T2"] }, data: { status: "OCCUPIED" } });
  await prisma.diningTable.update({ where: { id: tables["T9"] }, data: { status: "OCCUPIED" } });
  await prisma.diningTable.update({ where: { id: tables["T5"] }, data: { status: "RESERVED" } });

  const reservationSeeds = [
    {
      customerName: "Ananya Rao",
      customerPhone: "+91 90031 44512",
      customerEmail: "ananya.rao@example.com",
      partySize: 4,
      reservedFor: todayAt(20, 0),
      status: "CONFIRMED" as const,
      table: "T5",
      notes: "Anniversary dinner, please seat away from the door",
      userId: null,
    },
    {
      customerName: "Rohit Verma",
      customerPhone: "+91 99400 78123",
      customerEmail: "rohit.verma@example.com",
      partySize: 2,
      reservedFor: todayAt(20, 30),
      status: "PENDING" as const,
      table: "T6",
      notes: null,
      userId: null,
    },
    {
      customerName: "Sneha Kulkarni",
      customerPhone: "+91 98840 33210",
      customerEmail: "sneha.k@example.com",
      partySize: 6,
      reservedFor: todayAt(13, 0, 1),
      status: "CONFIRMED" as const,
      table: "T3",
      notes: "One high chair needed",
      userId: null,
    },
    {
      customerName: "Vikram Shah",
      customerPhone: "+91 90000 12009",
      customerEmail: "vikram.shah@example.com",
      partySize: 8,
      reservedFor: todayAt(19, 30, 1),
      status: "PENDING" as const,
      table: "T10",
      notes: "Office team dinner",
      userId: null,
    },
    {
      customerName: "Priya Nair",
      customerPhone: "+91 98400 55221",
      customerEmail: "customer@dinedesk.dev",
      partySize: 2,
      reservedFor: todayAt(19, 0, 3),
      status: "CONFIRMED" as const,
      table: "T12",
      notes: null,
      userId: guest.id,
    },
    {
      customerName: "Karthik Subramanian",
      customerPhone: "+91 98400 55222",
      customerEmail: "karthik@dinedesk.dev",
      partySize: 4,
      reservedFor: todayAt(12, 30, -2),
      status: "COMPLETED" as const,
      table: "T1",
      notes: null,
      userId: guestTwo.id,
    },
  ];

  for (const reservation of reservationSeeds) {
    await prisma.reservation.create({
      data: {
        customerName: reservation.customerName,
        customerPhone: reservation.customerPhone,
        customerEmail: reservation.customerEmail,
        partySize: reservation.partySize,
        reservedFor: reservation.reservedFor,
        status: reservation.status,
        tableId: tables[reservation.table],
        notes: reservation.notes,
        userId: reservation.userId,
      },
    });
  }

  const counts = {
    users: await prisma.user.count(),
    categories: await prisma.category.count(),
    menuItems: await prisma.menuItem.count(),
    tables: await prisma.diningTable.count(),
    orders: await prisma.order.count(),
    reservations: await prisma.reservation.count(),
  };

  console.log("Seed complete", counts);
  console.log("Staff:", chef.name, chefTwo.name, admin.name);
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
