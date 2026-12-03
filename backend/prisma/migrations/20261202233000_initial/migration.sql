BEGIN;

CREATE TYPE "UserRole" AS ENUM ('CLIENT', 'ADMIN');
CREATE TYPE "FlightStatus" AS ENUM ('SCHEDULED', 'DELAYED', 'CANCELLED');
CREATE TYPE "SeatStatus" AS ENUM ('AVAILABLE', 'LOCKED', 'OCCUPIED');
CREATE TYPE "SelectionStatus" AS ENUM ('ACTIVE', 'RELEASED', 'EXPIRED', 'CONFIRMED', 'CANCELLED');

CREATE TABLE "user" (
    "id" UUID NOT NULL,
    "username" TEXT NOT NULL,
    "password_hash" TEXT NOT NULL,
    "display_name" TEXT NOT NULL,
    "role" "UserRole" NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "user_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "aircraft_model" (
    "id" UUID NOT NULL,
    "code" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "rows" INTEGER NOT NULL,
    "seat_letters" TEXT NOT NULL,
    CONSTRAINT "aircraft_model_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "aircraft_model_rows_positive" CHECK ("rows" > 0)
);

CREATE TABLE "flight" (
    "id" UUID NOT NULL,
    "flight_number" TEXT NOT NULL,
    "origin" CHAR(3) NOT NULL,
    "destination" CHAR(3) NOT NULL,
    "departure_at" TIMESTAMPTZ(6) NOT NULL,
    "arrival_at" TIMESTAMPTZ(6) NOT NULL,
    "fare" INTEGER NOT NULL,
    "status" "FlightStatus" NOT NULL DEFAULT 'SCHEDULED',
    "aircraft_model_id" UUID NOT NULL,
    "seat_version" INTEGER NOT NULL DEFAULT 0,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,
    CONSTRAINT "flight_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "flight_aircraft_model_id_fkey" FOREIGN KEY ("aircraft_model_id")
        REFERENCES "aircraft_model" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "flight_distinct_route_endpoints" CHECK ("origin" <> "destination"),
    CONSTRAINT "flight_arrival_after_departure" CHECK ("arrival_at" > "departure_at"),
    CONSTRAINT "flight_fare_positive" CHECK ("fare" > 0)
);

CREATE TABLE "selection" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "flight_id" UUID NOT NULL,
    "status" "SelectionStatus" NOT NULL DEFAULT 'ACTIVE',
    "expires_at" TIMESTAMPTZ(6) NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(6) NOT NULL,
    CONSTRAINT "selection_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "selection_user_id_fkey" FOREIGN KEY ("user_id")
        REFERENCES "user" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "selection_flight_id_fkey" FOREIGN KEY ("flight_id")
        REFERENCES "flight" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

CREATE TABLE "flight_seat" (
    "id" UUID NOT NULL,
    "flight_id" UUID NOT NULL,
    "seat_code" TEXT NOT NULL,
    "row" INTEGER NOT NULL,
    "letter" CHAR(1) NOT NULL,
    "status" "SeatStatus" NOT NULL DEFAULT 'AVAILABLE',
    "selection_id" UUID,
    "locked_by_user_id" UUID,
    "lock_expires_at" TIMESTAMPTZ(6),
    CONSTRAINT "flight_seat_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "flight_seat_flight_id_fkey" FOREIGN KEY ("flight_id")
        REFERENCES "flight" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "flight_seat_selection_id_fkey" FOREIGN KEY ("selection_id")
        REFERENCES "selection" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "flight_seat_lock_consistency" CHECK (
        (
            "status" = 'LOCKED'
            AND "selection_id" IS NOT NULL
            AND "locked_by_user_id" IS NOT NULL
            AND "lock_expires_at" IS NOT NULL
        ) OR (
            "status" <> 'LOCKED'
            AND "selection_id" IS NULL
            AND "locked_by_user_id" IS NULL
            AND "lock_expires_at" IS NULL
        )
    )
);

CREATE TABLE "booking" (
    "id" UUID NOT NULL,
    "code" CHAR(8) NOT NULL,
    "selection_id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "flight_id" UUID NOT NULL,
    "seat_count" INTEGER NOT NULL,
    "total_amount" INTEGER NOT NULL,
    "card_last4" CHAR(4) NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "booking_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "booking_selection_id_fkey" FOREIGN KEY ("selection_id")
        REFERENCES "selection" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "booking_user_id_fkey" FOREIGN KEY ("user_id")
        REFERENCES "user" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "booking_flight_id_fkey" FOREIGN KEY ("flight_id")
        REFERENCES "flight" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

CREATE TABLE "booking_seat" (
    "id" UUID NOT NULL,
    "booking_id" UUID NOT NULL,
    "seat_id" UUID NOT NULL,
    "passenger_name" TEXT NOT NULL,
    CONSTRAINT "booking_seat_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "booking_seat_booking_id_fkey" FOREIGN KEY ("booking_id")
        REFERENCES "booking" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "booking_seat_seat_id_fkey" FOREIGN KEY ("seat_id")
        REFERENCES "flight_seat" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "booking_seat_passenger_name_not_blank" CHECK (length(trim("passenger_name")) > 0)
);

CREATE UNIQUE INDEX "user_username_key" ON "user" ("username");
CREATE UNIQUE INDEX "aircraft_model_code_key" ON "aircraft_model" ("code");
CREATE UNIQUE INDEX "flight_flight_number_key" ON "flight" ("flight_number");
CREATE INDEX "flight_origin_destination_departure_at_idx"
    ON "flight" ("origin", "destination", "departure_at");
CREATE UNIQUE INDEX "selection_active_user_flight_key"
    ON "selection" ("user_id", "flight_id") WHERE "status" = 'ACTIVE';
CREATE UNIQUE INDEX "flight_seat_flight_id_seat_code_key" ON "flight_seat" ("flight_id", "seat_code");
CREATE INDEX "flight_seat_flight_id_status_idx" ON "flight_seat" ("flight_id", "status");
CREATE INDEX "flight_seat_status_lock_expires_at_idx" ON "flight_seat" ("status", "lock_expires_at");
CREATE UNIQUE INDEX "booking_code_key" ON "booking" ("code");
CREATE UNIQUE INDEX "booking_selection_id_key" ON "booking" ("selection_id");
CREATE UNIQUE INDEX "booking_seat_seat_id_key" ON "booking_seat" ("seat_id");

COMMIT;
