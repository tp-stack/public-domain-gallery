FROM node:20-slim
WORKDIR /app
COPY package.json .
RUN npm install --production
COPY . .
RUN node seed.js
EXPOSE 4000
CMD ["node", "server.js"]
