const { prisma } = require('../config/db');
const { EmployeeProfile } = require('../models');

// GraphQL Type Definitions
const typeDefs = `#graphql
  type BankDetails {
    accountNumber: String
    ifscCode: String
    bankName: String
  }

  type LeaveBalance {
    id: ID!
    leaveType: String!
    allocated: Float!
    used: Float!
    pending: Float!
    year: Int!
  }

  type Payroll {
    id: ID!
    month: Int!
    year: Int!
    fiscalYear: String!
    basicSalary: Float!
    hra: Float!
    da: Float!
    grossPay: Float!
    netPay: Float!
    status: String!
  }

  type Employee {
    id: ID!
    email: String!
    role: String!
    firstName: String!
    lastName: String!
    department: String!
    joiningDate: String!
    bankDetails: BankDetails
    payrolls: [Payroll!]!
    leaveBalances: [LeaveBalance!]!
  }

  type Query {
    employee(id: ID!): Employee
    employees(department: String): [Employee!]!
  }
`;

// GraphQL Resolvers
const resolvers = {
  Query: {
    employee: async (_, { id }) => {
      // 1. Fetch from PostgreSQL
      const user = await prisma.user.findUnique({
        where: { id }
      });
      if (!user) return null;

      // 2. Fetch from MongoDB
      const profile = await EmployeeProfile.findOne({ employeeId: id });
      if (!profile) return null;

      return {
        id: user.id,
        email: user.email,
        role: user.role,
        firstName: profile.firstName,
        lastName: profile.lastName,
        department: profile.department,
        joiningDate: profile.joiningDate.toISOString(),
        bankDetails: profile.bankDetails
      };
    },
    
    employees: async (_, { department }) => {
      const query = { status: { $ne: 'TERMINATED' } };
      if (department) {
        query.department = department;
      }
      
      const profiles = await EmployeeProfile.find(query);
      const userIds = profiles.map(p => p.employeeId);
      
      const users = await prisma.user.findMany({
        where: { id: { in: userIds } }
      });

      const userMap = users.reduce((acc, u) => {
        acc[u.id] = u;
        return acc;
      }, {});

      return profiles.map(p => ({
        id: p.employeeId,
        email: userMap[p.employeeId]?.email || '',
        role: userMap[p.employeeId]?.role || '',
        firstName: p.firstName,
        lastName: p.lastName,
        department: p.department,
        joiningDate: p.joiningDate.toISOString(),
        bankDetails: p.bankDetails
      }));
    }
  },

  Employee: {
    payrolls: async (parent) => {
      return await prisma.payroll.findMany({
        where: { employeeId: parent.id },
        orderBy: { createdAt: 'desc' }
      });
    },
    
    leaveBalances: async (parent) => {
      return await prisma.leaveBalance.findMany({
        where: { employeeId: parent.id }
      });
    }
  }
};

module.exports = {
  typeDefs,
  resolvers
};
