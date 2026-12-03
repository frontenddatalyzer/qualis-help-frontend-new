import { Injectable, signal } from "@angular/core";
import { Products } from "../utils/products.enum";

@Injectable({
    providedIn: 'root'
})

export class GlobalService {
    dataLoaded = signal(false);

    products = Object.values(Products);
    selectedProduct = signal<Products>(this.products[0]);
    selectedVersion = signal<string | null>(null);

    setProduct(product: Products) {
        this.selectedProduct.set(product);
        this.selectedVersion.set(null); // new product → its latest version is picked after loading
    }

    setVersion(version: string | null) {
        this.selectedVersion.set(version);
    }

    isLoaded() {
        return this.dataLoaded();
    }

    markLoaded() {
        this.dataLoaded.set(true);
    }

    resetLoader() {
        this.dataLoaded.set(false);
    }
}