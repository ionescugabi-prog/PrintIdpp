import { Component } from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';
import { provideRouter, RouterOutlet } from '@angular/router';
import { Storefront } from './storefront';

@Component({ selector: 'pi-root', standalone: true, imports: [RouterOutlet], template: '<router-outlet />' })
class Root {}
bootstrapApplication(Root, {providers:[provideRouter([{path:'', component:Storefront},{path:'**',redirectTo:''}])]}).catch(console.error);
