// Release builds are GUI-only: without this attribute Windows opens a console (cmd) window beside the app.
#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

fn main() { itech_pen_lib::run(); }
