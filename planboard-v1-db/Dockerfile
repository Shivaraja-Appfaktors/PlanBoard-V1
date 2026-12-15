FROM flyway/flyway:10
COPY sql/migrations /flyway/sql/
COPY sql/callbacks /flyway/sql/callbacks/
ENTRYPOINT ["flyway"]
CMD ["migrate"]
