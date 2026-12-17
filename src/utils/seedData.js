export const PAGES_SEED = [
  {
    slug: "filter-fitting",
    name: "Filter Fitting Landing",
    short: "Filter Fitting",
    prefix: "FF",
    url: "aquaflow.com/filter-fitting",
    icon: "filter",
    color: "#0284c7",
    tint: "#e0f2fe",
  },
  {
    slug: "pipe",
    name: "Pipe Landing",
    short: "Pipe",
    prefix: "PP",
    url: "aquaflow.com/pipe",
    icon: "pipe",
    color: "#7c3aed",
    tint: "#ede9fe",
  },
  {
    slug: "water-heater",
    name: "Water Heater Landing",
    short: "Water Heater",
    prefix: "WH",
    url: "aquaflow.com/water-heater",
    icon: "heater",
    color: "#d97706",
    tint: "#fef3c7",
  },
];

const rawOrders = [
  ["filter-fitting", "FF-1001", "Rahim Uddin", "House 12, Road 5, Dhanmondi, Dhaka", "01712345678", 3200, "delivered", "2026-12-10", ""],
  ["filter-fitting", "FF-1002", "Karim Sheikh", "45/B, Mirpur 10, Dhaka", "01819876543", 4500, "delivered", "2026-12-11", ""],
  ["filter-fitting", "FF-1003", "Nasrin Akter", "Flat 3A, Uttara Sector 7, Dhaka", "01911223344", 2800, "processing", "2026-12-13", ""],
  ["filter-fitting", "FF-1004", "Jahid Hasan", "Station Road, Cumilla", "01615556677", 5200, "new", "2026-12-14", ""],
  ["filter-fitting", "FF-1005", "Sharmin Sultana", "22, Agrabad, Chattogram", "01521447788", 1900, "delivered", "2026-12-09", ""],
  ["filter-fitting", "FF-1006", "Mizanur Rahman", "College Road, Bogura", "01733669900", 3600, "cancelled", "2026-12-08", ""],
  ["pipe", "PP-2001", "Abdul Malek", "8, Nawabpur Road, Dhaka", "01711220033", 6400, "delivered", "2026-12-12", ""],
  ["pipe", "PP-2002", "Tanvir Ahmed", "120, Kazi Para, Gazipur", "01844556611", 4800, "processing", "2026-12-14", ""],
  ["pipe", "PP-2003", "Farhana Yasmin", "9/2, Shyamoli, Dhaka", "01922334455", 2500, "new", "2026-12-15", ""],
  ["pipe", "PP-2004", "Sohag Mia", "Bazar Road, Narsingdi", "01633778899", 8900, "delivered", "2026-12-10", ""],
  ["pipe", "PP-2005", "Rezaul Karim", "77, Sonadanga, Khulna", "01555667788", 3100, "delivered", "2026-12-11", ""],
  ["pipe", "PP-2006", "Sumaiya Islam", "14, Zindabazar, Sylhet", "01788990011", 5500, "new", "2026-12-13", ""],
  ["water-heater", "WH-3001", "Mahmudul Hasan", "House 5, Road 11, Banani, Dhaka", "01713334455", 16500, "delivered", "2026-12-09", "30L Electric Water Heater"],
  ["water-heater", "WH-3002", "Ruma Khatun", "33, Gulshan Avenue, Dhaka", "01812223344", 12500, "delivered", "2026-12-11", ""],
  ["water-heater", "WH-3003", "Shahidul Alam", "21, Halishahar, Chattogram", "01915556677", 18000, "processing", "2026-12-13", "50L Geyser, installation needed"],
  ["water-heater", "WH-3004", "Nusrat Jahan", "6, Bashundhara R/A, Dhaka", "01617778899", 14500, "new", "2026-12-14", ""],
  ["water-heater", "WH-3005", "Arif Chowdhury", "50, Uttara Model Town, Dhaka", "01521112233", 21000, "delivered", "2026-12-08", ""],
  ["water-heater", "WH-3006", "Hasina Begum", "Station Road, Mymensingh", "01722334466", 9800, "cancelled", "2026-12-10", ""],
  ["water-heater", "WH-3007", "Rakib Hossain", "18, Rampura, Dhaka", "01899887766", 15200, "new", "2026-12-15", "Call before delivery"],
];

// Example page-specific data: product info + extra fields (each landing page can send its own)
const PRODUCTS = {
  "WH-3001": { name: "Electric Water Heater", price: 16500, quantity: 1 },
  "WH-3003": { name: "Electric Water Heater", price: 18000, quantity: 1 },
  "WH-3004": { name: "Electric Water Heater", price: 14500, quantity: 1 },
  "WH-3007": { name: "Electric Water Heater", price: 15200, quantity: 1 },
};

const EXTRAS = {
  "WH-3001": { capacity: "30L", installation: "Included" },
  "WH-3003": { capacity: "50L", installation: "Needed" },
  "WH-3004": { capacity: "25L" },
  "WH-3007": { capacity: "35L", callBeforeDelivery: true },
  "FF-1004": { filterType: "RO", stages: 3 },
  "PP-2004": { pipeType: "PVC", lengthFt: 20 },
};

export const ORDERS_SEED = rawOrders.map((r) => ({
  page: r[0],
  orderId: r[1],
  name: r[2],
  address: r[3],
  phone: r[4],
  amount: r[5],
  status: r[6],
  date: r[7],
  note: r[8],
  product: PRODUCTS[r[1]] || null,
  extra: EXTRAS[r[1]] || {},
}));
