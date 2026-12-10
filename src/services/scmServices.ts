import {
  MOCK_CUSTOMERS,
  MOCK_GRNS,
  MOCK_INVENTORY,
  MOCK_ORDERS,
  MOCK_POS,
  MOCK_PRODUCTS,
  MOCK_RETURNS,
  MOCK_SETTLEMENTS,
  MOCK_SHIPMENTS,
  MOCK_SUPPLIERS,
  MOCK_TENANTS,
  MOCK_WAREHOUSES,
  MOCK_WAVES,
} from '../mocks/scmData';

/**
 * Clean service abstraction layer.
 * Currently backed by local mock datasets; ready for 1:1 replacement with Spring Boot /api/v1 REST calls.
 */
export const scmServices = {
  orders: {
    list: async () => Promise.resolve(MOCK_ORDERS),
  },
  inventory: {
    list: async () => Promise.resolve(MOCK_INVENTORY),
  },
  warehouses: {
    list: async () => Promise.resolve(MOCK_WAREHOUSES),
    listGrns: async () => Promise.resolve(MOCK_GRNS),
    listWaves: async () => Promise.resolve(MOCK_WAVES),
  },
  logistics: {
    listShipments: async () => Promise.resolve(MOCK_SHIPMENTS),
  },
  procurement: {
    listPos: async () => Promise.resolve(MOCK_POS),
  },
  suppliers: {
    list: async () => Promise.resolve(MOCK_SUPPLIERS),
  },
  catalog: {
    list: async () => Promise.resolve(MOCK_PRODUCTS),
  },
  customers: {
    list: async () => Promise.resolve(MOCK_CUSTOMERS),
  },
  returns: {
    list: async () => Promise.resolve(MOCK_RETURNS),
  },
  billing: {
    listSettlements: async () => Promise.resolve(MOCK_SETTLEMENTS),
  },
  platform: {
    listTenants: async () => Promise.resolve(MOCK_TENANTS),
  },
};
