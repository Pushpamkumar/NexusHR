FROM node:18-alpine

WORKDIR /usr/src/app

COPY package*.json ./

RUN npm install

COPY . .

# Generate Prisma client files inside container
RUN npx prisma generate --schema=src/prisma/schema.prisma

EXPOSE 5000

CMD ["npm", "start"]
