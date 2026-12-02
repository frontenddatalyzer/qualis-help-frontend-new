import { CommonModule } from '@angular/common';
import { Component } from '@angular/core';
import { CommonHelp } from '../../../common-help/common-help';

@Component({
  selector: 'app-analytics-doc',
  imports: [
    CommonModule,
    CommonHelp
  ],
  templateUrl: './analytics-doc.html',
  styleUrl: './analytics-doc.scss'
})
export class AnalyticsDoc {

}
