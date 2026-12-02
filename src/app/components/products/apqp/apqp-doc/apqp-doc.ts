import { CommonModule } from '@angular/common';
import { Component } from '@angular/core';
import { CommonHelp } from '../../../common-help/common-help';

@Component({
  selector: 'app-apqp-doc',
  imports: [
    CommonModule,
    CommonHelp
  ],
  templateUrl: './apqp-doc.html',
  styleUrl: './apqp-doc.scss'
})
export class ApqpDoc {

}
