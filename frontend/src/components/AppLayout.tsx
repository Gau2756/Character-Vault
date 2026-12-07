import { Outlet } from "react-router-dom";

import Navbar from "./Navbar";

export default function AppLayout() {

    return (
        <div className="app-layout">

            <Navbar />

            <div className="page-content">

                <Outlet />

            </div>

            <footer className="site-footer">

                Character Vault — Character Management System

            </footer>

        </div>
    );
}