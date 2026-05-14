import { Component, OnInit } from '@angular/core';
import { DataService, DashboardTile } from '../services/data.service';

@Component({
  selector: 'app-dashboard',
  templateUrl: './dashboard.component.html',
  styleUrls: ['./dashboard.component.css']
})
export class DashboardComponent implements OnInit {
  tiles: DashboardTile[] = [];

  constructor(private dataService: DataService) {}

  ngOnInit(): void {
    this.tiles = this.dataService.getDashboardTiles();
  }
}
