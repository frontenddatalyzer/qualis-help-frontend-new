import { Injectable, signal } from "@angular/core";
import { Products } from "../utils/products.enum";

@Injectable({
    providedIn: 'root'
})

export class GlobalService {
    dataLoaded = signal(false);

    products = Object.values(Products);
    selectedProduct = signal<Products>(this.products[0]);

    setProduct(product: Products) {
        this.selectedProduct.set(product);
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