FROM flyway/flyway:10

# Production migration files only — seeds/dev is intentionally excluded so
# dev credentials never reach the production image.
COPY sql/migrations /flyway/sql/
COPY sql/callbacks  /flyway/sql/callbacks/
COPY flyway.conf    /flyway/conf/flyway.conf

ENTRYPOINT ["flyway"]
CMD ["migrate"]
