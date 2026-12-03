# Stage 1: Build the application
FROM maven:3.9-eclipse-temurin-23-alpine AS build
WORKDIR /app

# Copy the pom.xml file and download dependencies (for caching)
COPY pom.xml .
RUN mvn dependency:go-offline -B

# Copy the source code and build the application
COPY src ./src
RUN mvn clean package -DskipTests

# Stage 2: Run the application
FROM eclipse-temurin:23-jre-alpine
WORKDIR /app
RUN apk add --no-cache ffmpeg

# Copy the built jar from the build stage
COPY --from=build /app/target/*.jar app.jar

# Expose port 8080
EXPOSE 8080

# Command to run the application
ENTRYPOINT ["java", "-jar", "app.jar"]
