CREATE TABLE payment (
    pay_id SERIAL PRIMARY KEY,
    status VARCHAR(10),
    amount FLOAT,
    sender_id INT,
    recipient_id INT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);