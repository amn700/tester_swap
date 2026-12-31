ARG		JDK_TAG=21-jdk-alpine-3.24
ARG		JRE_TAG=21-jre-alpine-3.24

# ------------------------------------------ #

FROM	eclipse-temurin:${JDK_TAG} AS base

WORKDIR	/app

# ------------------------------------------ #

FROM	base AS build

COPY	.mvn/ .mvn/
COPY	pom.xml mvnw ./

RUN		chmod +x mvnw

RUN		./mvnw -B -q dependency:go-offline

COPY	src/ ./src

RUN		./mvnw -B package -DskipTests \
		&& cp target/*.jar application.jar
RUN		java -Djarmode=tools -jar application.jar \
		extract --layers --destination extracted

# ------------------------------------------ #

FROM	eclipse-temurin:${JRE_TAG}

RUN		addgroup -S -g 1001 spring \
		&& adduser -S -D -H -u 1001 -G spring -s /sbin/nologin spring

COPY	--from=build /app/extracted/dependencies/ ./
COPY	--from=build /app/extracted/spring-boot-loader/ ./
COPY	--from=build /app/extracted/snapshot-dependencies/ ./
COPY	--from=build /app/extracted/application/ ./

RUN		mkdir -p /data/avatars \
		&& chown -R spring:spring /data

USER	spring:spring

EXPOSE	8080

ENV		JAVA_TOOL_OPTIONS="-XX:MaxRAMPercentage=75.0 -XX:+ExitOnOutOfMemoryError"

ENTRYPOINT ["java", "-jar", "application.jar"]
# ------------------------------------------ #
