USE dineflow_db;

INSERT INTO menu_items (name,category,description,price,rating,available,veg,image) VALUES
('Truffle Mushroom Pizza','Pizza','Wild mushrooms, truffle oil and mozzarella.',349,4.9,1,1,'https://images.unsplash.com/photo-1574071318508-1cdbab80d002?w=800&q=80'),
('Smoky Paneer Tikka Pizza','Pizza','Tandoori paneer, peppers, onion and cheese.',329,4.8,1,1,'https://images.unsplash.com/photo-1579751626657-72bc17010498?w=800&q=80'),
('Classic Margherita','Pizza','Tomato, basil and mozzarella.',249,4.7,1,1,'https://images.unsplash.com/photo-1574071318508-1cdbab80d002?w=800&q=80'),
('Bistro Smash Burger','Burgers','Double patty, cheddar, onion and house sauce.',399,4.9,1,0,'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?w=800&q=80'),
('Crispy Chicken Burger','Burgers','Crispy chicken, lettuce and spicy mayo.',349,4.7,1,0,'https://images.unsplash.com/photo-1606755962773-d324e0a13086?w=800&q=80'),
('Creamy Alfredo Pasta','Pasta','Creamy parmesan sauce with herbs.',299,4.8,1,1,'https://images.unsplash.com/photo-1473093295043-cdd812d0e601?w=800&q=80'),
('Arrabbiata Pasta','Pasta','Tomato chilli sauce with garlic and basil.',279,4.6,1,1,'https://images.unsplash.com/photo-1473093295043-cdd812d0e601?w=800&q=80'),
('Paneer Butter Masala','Indian','Paneer cooked in a rich tomato butter gravy.',319,4.8,1,1,'https://images.unsplash.com/photo-1631452180519-c014fe946bc7?w=800&q=80'),
('Chicken Biryani','Indian','Aromatic basmati rice with spiced chicken.',379,4.9,1,0,'https://images.unsplash.com/photo-1563379091339-03246963d51a?w=800&q=80'),
('Chocolate Lava Cake','Desserts','Warm chocolate cake with a molten centre.',199,4.8,1,1,'https://images.unsplash.com/photo-1606313564200-e75d5e30476c?w=800&q=80'),
('Classic Cheesecake','Desserts','Creamy baked cheesecake.',229,4.7,1,1,'https://images.unsplash.com/photo-1565958011703-44f9829ba187?w=800&q=80'),
('Fresh Lime Soda','Drinks','Refreshing lime soda.',99,4.6,1,1,'https://images.unsplash.com/photo-1513558161293-cdaf765ed2fd?w=800&q=80')
ON DUPLICATE KEY UPDATE name=VALUES(name);
