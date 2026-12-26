FROM dart:stable AS build
WORKDIR /app

COPY afnova_relay.dart ./
RUN mkdir -p /app/bin && dart compile exe afnova_relay.dart -o /app/bin/afnova_relay

FROM scratch
COPY --from=build /runtime/ /
COPY --from=build /app/bin/afnova_relay /app/bin/afnova_relay

EXPOSE 8080
CMD ["/app/bin/afnova_relay"]
