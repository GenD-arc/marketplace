-- Optional: sample listings without photos (each shows its category icon).
-- For screenshots, it's better to create a few listings with real photos in the app.
insert into public.listings (title, description, price, category, seller_email, location) values
  ('IKEA desk, white', 'Sturdy desk, 120 x 60 cm. Minor scratches. Pickup only.', 40, 'Home Goods', 'seller@example.com', 'Palo Alto, CA'),
  ('Road bike, 54 cm', 'Aluminum frame, recently tuned. New tires.', 220, 'Sporting Goods', 'seller@example.com', 'Palo Alto, CA'),
  ('Acoustic guitar', 'Great beginner guitar with soft case and extra strings.', 85, 'Musical Instruments', 'seller@example.com', 'Menlo Park, CA'),
  ('Moving boxes', 'About 20 boxes, various sizes. Free to whoever picks them up.', 0, 'Free Stuff', 'seller@example.com', 'Palo Alto, CA');
