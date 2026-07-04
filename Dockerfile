FROM node:18-alpine

WORKDIR /app

# install dependencies
COPY package.json ./
RUN npm install --production

# copy app
COPY . /app

EXPOSE 8080

CMD ["npm", "start"]
