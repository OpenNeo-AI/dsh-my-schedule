/**
 * DeepSeek Harness "My Schedule" — browser half.
 *
 * Registers the My Schedule entry in the left sidebar and the calendar page it
 * opens in the main column. The page renders day, week, and month views over
 * the Host store, and its editor reaches the same records as the `my_schedule`
 * agent tool.
 */

window.__ModuleLoader__.load({
  id: 'dsh-my-schedule',
  factory(require) {
    const React = require('react')
    const h = React.createElement
    const { useCallback, useEffect, useMemo, useRef, useState } = React

    const NS = 'mySchedule'
    const PANEL_ID = 'my-schedule'
    const STATE_ROUTE = 'api/dsh-my-schedule/state'
    const HOUR_HEIGHT = 52
    const DAY_MINUTES = 24 * 60

    const zh = {
      panel: '我的日程',
      title: '我的日程',
      subtitle: '把对话里提到的安排收进一张日历：按日、周或月查看，也可以在这里直接新建和调整。',
      newEvent: '新建日程',
      refresh: '刷新',
      refreshing: '刷新中…',
      today: '今天',
      prev: '上一段',
      next: '下一段',
      viewLabel: '日历视图',
      viewDay: '日',
      viewWeek: '周',
      viewMonth: '月',
      count: '{count} 项日程',
      loading: '正在读取日程…',
      loadFailed: '读取日程失败：{message}',
      retry: '重试',
      badRequest: '请求格式不正确',
      tooLarge: '请求内容过大',
      networkError: '无法连接 DSH 服务，请确认 Host 仍在运行',
      httpError: '请求失败（HTTP {status}）',
      internalError: 'DSH 内部错误，请稍后重试',
      unknownId: '这条日程已经被删除或不存在',
      invalidTime: '时间需要使用 24 小时制，且结束时间要晚于开始时间',
      invalidDate: '日期不正确',
      invalidField: '日程内容不符合要求',
      actionFailed: '操作失败：{message}',
      savedCreated: '已创建「{title}」',
      savedUpdated: '已保存「{title}」',
      deletedNotice: '已删除「{title}」',
      emptyTitle: '还没有日程',
      emptyHint: '点击日期查看当天，或点「新建日程」；也可以直接告诉我“明天下午三点开会”，我会记录到这张日历里。',
      allDay: '全天',
      fromChat: '来自对话',
      moreEvents: '还有 {count} 项',
      addOnDate: '在 {date} 新建日程',
      openDayView: '查看 {date} 的日视图',
      monthGridLabel: '日程月视图：{month}',
      weekGridLabel: '日程周视图',
      dayGridLabel: '日程日视图',
      weekdayHeader: '星期',
      dayAgenda: '当日安排',
      dayAgendaCount: '{count} 项',
      dayEmpty: '这一天没有安排，留一点空白也很好。',
      noEventsInView: '当前视图没有日程',
      noEventsInViewHint: '换一个日期看看，或新建一条安排。',
      addAtTime: '在 {time} 新建日程',
      addAllDay: '在 {date} 新建全天日程',
      eventDetails: '编辑日程',
      newEventTitle: '新建日程',
      editEventTitle: '编辑日程',
      close: '关闭',
      titleLabel: '标题',
      titlePlaceholder: '例如：与设计团队评审原型',
      dateLabel: '日期',
      allDayLabel: '全天日程',
      startLabel: '开始',
      endLabel: '结束（可选）',
      timeHint: '不填写结束时间时，默认持续一小时。',
      timeHintAllDay: '全天日程显示在日历顶部，不占用具体时段。',
      categoryLabel: '分类',
      locationLabel: '地点或链接（可选）',
      locationPlaceholder: '例如：3 楼会议室 / 会议链接',
      notesLabel: '备注（可选）',
      notesPlaceholder: '补充议程、准备事项或相关背景',
      save: '保存',
      saving: '保存中…',
      cancel: '取消',
      delete: '删除',
      deleteConfirm: '删除后无法恢复。',
      confirmDelete: '确认删除',
      keepEvent: '保留日程',
      errorTitleRequired: '请填写日程标题',
      errorDateRequired: '请选择日期',
      errorTimeRequired: '请选择开始时间',
      errorEndAfterStart: '结束时间需要晚于开始时间',
      sourceLabel: '来源',
      sourceManual: '手动添加',
      sourceChat: '来自对话',
      storageHint: '日程保存在 DSH 数据目录的 my-schedule/schedule.json。停用插件后页面和 my_schedule 工具消失，已保存的记录保留。',
      previousMonth: '上个月',
      nextMonth: '下个月',
      previousWeek: '上一周',
      nextWeek: '下一周',
      previousDay: '前一天',
      nextDay: '后一天',
      categoryWork: '工作',
      categoryMeeting: '会议',
      categoryPersonal: '个人',
      categoryReminder: '提醒',
    }

    const en = {
      panel: 'My schedule',
      title: 'My schedule',
      subtitle: 'Keep plans from the conversation on one calendar. Switch between day, week, and month, or add and adjust events here.',
      newEvent: 'New event',
      refresh: 'Refresh',
      refreshing: 'Refreshing…',
      today: 'Today',
      prev: 'Previous',
      next: 'Next',
      viewLabel: 'Calendar view',
      viewDay: 'Day',
      viewWeek: 'Week',
      viewMonth: 'Month',
      count: '{count} event(s)',
      loading: 'Loading schedule…',
      loadFailed: 'Could not read the schedule: {message}',
      retry: 'Retry',
      badRequest: 'The request body is malformed',
      tooLarge: 'The request body is too large',
      networkError: 'Cannot reach the DSH service; check that the Host is still running',
      httpError: 'Request failed (HTTP {status})',
      internalError: 'DSH reported an internal error; try again shortly',
      unknownId: 'That event was already deleted or never existed',
      invalidTime: 'Use 24-hour times, and make the end later than the start',
      invalidDate: 'The date is not valid',
      invalidField: 'The event details are not valid',
      actionFailed: 'Action failed: {message}',
      savedCreated: 'Created “{title}”',
      savedUpdated: 'Saved “{title}”',
      deletedNotice: 'Deleted “{title}”',
      emptyTitle: 'No events yet',
      emptyHint: 'Pick a date to open that day, or use New event. You can also say “I have a meeting tomorrow at 3 pm” and I will put it here.',
      allDay: 'All day',
      fromChat: 'From chat',
      moreEvents: '{count} more',
      addOnDate: 'Add an event on {date}',
      openDayView: 'Open the day view for {date}',
      monthGridLabel: 'Schedule month view: {month}',
      weekGridLabel: 'Schedule week view',
      dayGridLabel: 'Schedule day view',
      weekdayHeader: 'Weekday',
      dayAgenda: 'This day',
      dayAgendaCount: '{count} event(s)',
      dayEmpty: 'Nothing scheduled for this day. A little empty space is fine.',
      noEventsInView: 'No events in this view',
      noEventsInViewHint: 'Try another date, or add an event.',
      addAtTime: 'Add an event at {time}',
      addAllDay: 'Add an all-day event on {date}',
      eventDetails: 'Edit event',
      newEventTitle: 'New event',
      editEventTitle: 'Edit event',
      close: 'Close',
      titleLabel: 'Title',
      titlePlaceholder: 'For example: review the prototype with the design team',
      dateLabel: 'Date',
      allDayLabel: 'All-day event',
      startLabel: 'Starts',
      endLabel: 'Ends (optional)',
      timeHint: 'Without an end time, the event lasts one hour.',
      timeHintAllDay: 'An all-day event sits above the time grid and takes no specific slot.',
      categoryLabel: 'Category',
      locationLabel: 'Place or link (optional)',
      locationPlaceholder: 'For example: meeting room 3 / call link',
      notesLabel: 'Notes (optional)',
      notesPlaceholder: 'Add an agenda, preparation, or context',
      save: 'Save',
      saving: 'Saving…',
      cancel: 'Cancel',
      delete: 'Delete',
      deleteConfirm: 'Deleting cannot be undone.',
      confirmDelete: 'Confirm delete',
      keepEvent: 'Keep event',
      errorTitleRequired: 'Add a title',
      errorDateRequired: 'Choose a date',
      errorTimeRequired: 'Choose a start time',
      errorEndAfterStart: 'The end time must be later than the start time',
      sourceLabel: 'Source',
      sourceManual: 'Added here',
      sourceChat: 'From chat',
      storageHint: 'Events live in my-schedule/schedule.json in the DSH data directory. Disabling the plugin removes the page and the my_schedule tool but leaves saved events in place.',
      previousMonth: 'Previous month',
      nextMonth: 'Next month',
      previousWeek: 'Previous week',
      nextWeek: 'Next week',
      previousDay: 'Previous day',
      nextDay: 'Next day',
      categoryWork: 'Work',
      categoryMeeting: 'Meeting',
      categoryPersonal: 'Personal',
      categoryReminder: 'Reminder',
    }

    const STYLES = `
.msc-page {
  display: flex;
  flex-direction: column;
  height: 100%;
  min-height: 0;
  color: var(--dsw-alias-label-primary);
  background: var(--dsw-alias-bg-base);
}
.msc-scroll {
  flex: 1 1 auto;
  min-height: 0;
  overflow-y: auto;
  padding: 24px clamp(18px, 3.2vw, 40px) 36px;
}
.msc-column {
  display: flex;
  flex-direction: column;
  gap: 14px;
  width: 100%;
  max-width: 1180px;
  min-height: 100%;
  margin: 0 auto;
}
.msc-header {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 18px;
  padding-top: 2px;
}
.msc-heading { min-width: 0; }
.msc-title-row {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
}
.msc-title {
  margin: 0;
  font-size: 22px;
  font-weight: 500;
  line-height: 1.3;
  letter-spacing: -0.01em;
}
.msc-subtitle {
  margin: 6px 0 0;
  max-width: 670px;
  font-size: 13px;
  line-height: 1.55;
  color: var(--dsw-alias-label-secondary);
}
.msc-count-pill {
  display: inline-flex;
  align-items: center;
  width: fit-content;
  padding: 3px 10px;
  border: 0.5px solid var(--dsw-alias-border-l1);
  border-radius: 999px;
  background: var(--dsw-alias-bg-layer-1);
  font-size: 11px;
  color: var(--dsw-alias-label-secondary);
  white-space: nowrap;
}
.msc-header-actions {
  display: flex;
  align-items: center;
  gap: 8px;
  flex: none;
}
.msc-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  box-sizing: border-box;
  min-height: 32px;
  padding: 5px 12px;
  border: 0.5px solid var(--dsw-alias-border-l4);
  border-radius: var(--dsw-radius-sm);
  background: var(--dsw-alias-bg-base);
  color: var(--dsw-alias-label-primary);
  font: inherit;
  font-size: 12px;
  line-height: 1.4;
  white-space: nowrap;
  cursor: pointer;
  transition: background 120ms ease, border-color 120ms ease;
}
.msc-btn:hover:not(:disabled) { background: var(--dsw-alias-interactive-bg-hover); }
.msc-btn:disabled { opacity: 0.5; cursor: default; }
.msc-btn-primary {
  border-color: transparent;
  background: var(--dsw-alias-brand-primary);
  color: var(--dsw-alias-label-primary-foreground);
}
.msc-btn-primary:hover:not(:disabled) { background: var(--dsw-alias-button-primary-hover); }
.msc-btn-ghost {
  border-color: transparent;
  background: transparent;
  color: var(--dsw-alias-label-secondary);
}
.msc-btn-danger { color: var(--dsw-alias-state-error-primary); }
.msc-btn-danger:hover:not(:disabled) { background: var(--dsw-alias-interactive-bg-hover-danger); }
.msc-btn-confirm {
  border-color: var(--dsw-alias-state-error-primary);
  font-weight: 600;
}
.msc-icon-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 30px;
  height: 30px;
  padding: 0;
  border: 0;
  border-radius: var(--dsw-radius-sm);
  background: transparent;
  color: var(--dsw-alias-label-secondary);
  cursor: pointer;
}
.msc-icon-btn:hover:not(:disabled) { background: var(--dsw-alias-interactive-bg-hover); color: var(--dsw-alias-label-primary); }
.msc-icon-btn:disabled { opacity: 0.45; cursor: default; }
.msc-toolbar {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
}
.msc-nav {
  display: inline-flex;
  align-items: center;
  gap: 2px;
  padding: 2px;
  border: 0.5px solid var(--dsw-alias-border-l1);
  border-radius: var(--dsw-radius-sm);
  background: var(--dsw-alias-bg-layer-1);
}
.msc-today-btn {
  min-height: 28px;
  padding: 3px 10px;
  border: 0;
  border-radius: calc(var(--dsw-radius-sm) - 2px);
  background: transparent;
  color: var(--dsw-alias-label-primary);
  font: inherit;
  font-size: 12px;
  cursor: pointer;
}
.msc-today-btn:hover { background: var(--dsw-alias-interactive-bg-hover); }
.msc-period {
  flex: 1 1 220px;
  min-width: 160px;
  margin: 0 0 0 4px;
  font-size: 15px;
  font-weight: 500;
  line-height: 1.4;
}
.msc-viewswitch {
  display: inline-flex;
  gap: 2px;
  padding: 2px;
  border: 0.5px solid var(--dsw-alias-border-l1);
  border-radius: var(--dsw-radius-sm);
  background: var(--dsw-alias-bg-layer-1);
}
.msc-viewbtn {
  min-width: 42px;
  min-height: 28px;
  padding: 3px 12px;
  border: 0;
  border-radius: calc(var(--dsw-radius-sm) - 2px);
  background: transparent;
  color: var(--dsw-alias-label-secondary);
  font: inherit;
  font-size: 12px;
  cursor: pointer;
}
.msc-viewbtn:hover { color: var(--dsw-alias-label-primary); }
.msc-viewbtn[aria-pressed='true'] {
  background: var(--dsw-alias-brand-primary);
  color: var(--dsw-alias-label-primary-foreground);
}
.msc-notice {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  box-sizing: border-box;
  padding: 8px 10px 8px 12px;
  border: 0.5px solid var(--dsw-alias-border-l1);
  border-radius: var(--dsw-radius-md);
  background: var(--dsw-alias-bg-layer-1);
  font-size: 12px;
  line-height: 1.5;
}
.msc-notice[data-kind='error'] {
  border-color: var(--dsw-alias-state-error-primary);
  color: var(--dsw-alias-state-error-primary);
}
.msc-notice[data-kind='success'] { color: var(--dsw-alias-label-primary); }
.msc-error-card,
.msc-loading {
  box-sizing: border-box;
  padding: 16px;
  border: 0.5px solid var(--dsw-alias-border-l1);
  border-radius: var(--dsw-radius-md);
  background: var(--dsw-alias-bg-layer-1);
  font-size: 13px;
  line-height: 1.55;
  color: var(--dsw-alias-label-secondary);
}
.msc-error-card {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 14px;
  border-color: var(--dsw-alias-state-error-primary);
  color: var(--dsw-alias-state-error-primary);
}
.msc-error-card .msc-btn { flex: none; color: var(--dsw-alias-label-primary); }
.msc-empty-banner {
  display: flex;
  align-items: flex-start;
  gap: 10px;
  padding: 11px 14px;
  border: 0.5px dashed var(--dsw-alias-border-l3);
  border-radius: var(--dsw-radius-md);
  background: var(--dsw-alias-bg-layer-1);
  font-size: 12px;
  line-height: 1.55;
  color: var(--dsw-alias-label-secondary);
}
.msc-empty-banner svg { flex: none; margin-top: 1px; }
.msc-empty-banner strong {
  display: block;
  margin-bottom: 1px;
  color: var(--dsw-alias-label-primary);
  font-weight: 600;
}
.msc-month {
  display: flex;
  flex-direction: column;
  border: 0.5px solid var(--dsw-alias-border-l1);
  border-radius: var(--dsw-radius-md);
  background: var(--dsw-alias-bg-base);
  overflow: hidden;
}
.msc-month-weekdays {
  display: grid;
  grid-template-columns: repeat(7, minmax(0, 1fr));
  border-bottom: 0.5px solid var(--dsw-alias-border-l1);
  background: var(--dsw-alias-bg-layer-1);
}
.msc-month-weekday {
  padding: 8px 8px 7px;
  font-size: 11px;
  line-height: 1.4;
  color: var(--dsw-alias-label-secondary);
  text-align: left;
}
.msc-month-grid {
  display: grid;
  grid-template-columns: repeat(7, minmax(0, 1fr));
  grid-template-rows: repeat(6, minmax(112px, 1fr));
}
.msc-month-cell {
  display: flex;
  flex-direction: column;
  gap: 4px;
  min-width: 0;
  min-height: 112px;
  box-sizing: border-box;
  padding: 5px;
  border-right: 0.5px solid var(--dsw-alias-border-l1);
  border-bottom: 0.5px solid var(--dsw-alias-border-l1);
  background: var(--dsw-alias-bg-base);
}
.msc-month-cell:nth-child(7n) { border-right: 0; }
.msc-month-cell:nth-last-child(-n + 7) { border-bottom: 0; }
.msc-month-cell[data-outside='true'] { background: var(--dsw-alias-bg-layer-1); }
.msc-month-cell[data-outside='true'] .msc-daynum { color: var(--dsw-alias-label-secondary); opacity: 0.65; }
.msc-month-cellhead {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 4px;
  min-height: 24px;
}
.msc-daynum {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 26px;
  height: 26px;
  padding: 0 3px;
  border: 0;
  border-radius: 999px;
  background: transparent;
  color: var(--dsw-alias-label-primary);
  font: inherit;
  font-size: 12px;
  font-variant-numeric: tabular-nums;
  cursor: pointer;
}
.msc-daynum:hover { background: var(--dsw-alias-interactive-bg-hover); }
.msc-month-cell[data-today='true'] .msc-daynum {
  background: var(--dsw-alias-brand-primary);
  color: var(--dsw-alias-label-primary-foreground);
  font-weight: 600;
}
.msc-add-mini {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 24px;
  height: 24px;
  padding: 0;
  border: 0;
  border-radius: var(--dsw-radius-sm);
  background: transparent;
  color: var(--dsw-alias-label-secondary);
  opacity: 0;
  cursor: pointer;
}
.msc-month-cell:hover .msc-add-mini,
.msc-add-mini:focus-visible { opacity: 1; }
.msc-add-mini:hover { background: var(--dsw-alias-interactive-bg-hover); color: var(--dsw-alias-label-primary); }
.msc-month-events {
  display: flex;
  flex-direction: column;
  gap: 3px;
  min-height: 0;
  overflow: hidden;
}
.msc-event {
  --msc-accent: var(--dsw-alias-state-idle-primary);
}
.msc-event[data-category='work'] { --msc-accent: var(--dsw-alias-brand-primary); }
.msc-event[data-category='meeting'] { --msc-accent: var(--dsw-alias-state-warn-primary); }
.msc-event[data-category='personal'] { --msc-accent: var(--dsw-alias-state-success-primary); }
.msc-event[data-category='reminder'] { --msc-accent: var(--dsw-alias-state-error-primary); }
.msc-month-event {
  display: flex;
  align-items: center;
  gap: 5px;
  width: 100%;
  min-width: 0;
  box-sizing: border-box;
  padding: 3px 5px 3px 6px;
  border: 0;
  border-left: 3px solid var(--msc-accent);
  border-radius: 4px;
  background: var(--dsw-alias-bg-layer-1);
  color: var(--dsw-alias-label-primary);
  font: inherit;
  font-size: 11px;
  line-height: 1.35;
  text-align: left;
  cursor: pointer;
}
.msc-month-event:hover { background: var(--dsw-alias-interactive-bg-hover); }
.msc-month-event:focus-visible {
  outline-offset: -2px;
}
.msc-chat-mark {
  flex: none;
  display: block;
  color: var(--dsw-alias-label-secondary);
}
.msc-chip-time {
  flex: none;
  color: var(--dsw-alias-label-secondary);
  font-size: 10px;
  font-variant-numeric: tabular-nums;
}
.msc-chip-title {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.msc-more-events {
  align-self: flex-start;
  padding: 1px 4px;
  border: 0;
  border-radius: 3px;
  background: transparent;
  color: var(--dsw-alias-label-secondary);
  font: inherit;
  font-size: 10px;
  cursor: pointer;
}
.msc-more-events:hover { background: var(--dsw-alias-interactive-bg-hover); color: var(--dsw-alias-label-primary); }
.msc-timegrid {
  min-width: 0;
  border: 0.5px solid var(--dsw-alias-border-l1);
  border-radius: var(--dsw-radius-md);
  background: var(--dsw-alias-bg-base);
  overflow: hidden;
}
.msc-tg-scroll {
  max-height: clamp(440px, 66vh, 760px);
  overflow: auto;
  overscroll-behavior: contain;
  scrollbar-gutter: stable;
}
.msc-tg-inner { min-width: 720px; }
.msc-timegrid[data-days='1'] .msc-tg-inner { min-width: 0; }
.msc-tg-sticky {
  position: sticky;
  top: 0;
  z-index: 5;
  background: var(--dsw-alias-bg-base);
  box-shadow: 0 1px 0 var(--dsw-alias-border-l1);
}
.msc-tg-head {
  display: grid;
  align-items: stretch;
  min-height: 44px;
  border-bottom: 0.5px solid var(--dsw-alias-border-l1);
  background: var(--dsw-alias-bg-layer-1);
}
.msc-tg-corner {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  padding-right: 8px;
  color: var(--dsw-alias-label-secondary);
  font-size: 10px;
}
.msc-tg-dayhead {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 2px;
  min-width: 0;
  padding: 3px 2px;
  border-left: 0.5px solid var(--dsw-alias-border-l1);
  background: transparent;
  color: var(--dsw-alias-label-secondary);
  font: inherit;
  font-size: 11px;
}
.msc-tg-daylabel {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  min-width: 0;
  padding: 2px 3px;
  border: 0;
  border-radius: var(--dsw-radius-sm);
  background: transparent;
  color: inherit;
  font: inherit;
  font-size: inherit;
  cursor: pointer;
}
.msc-tg-daylabel:hover { background: var(--dsw-alias-interactive-bg-hover); }
.msc-tg-dayhead[data-today='true'] { color: var(--dsw-alias-label-primary); }
.msc-tg-addday {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex: none;
  width: 24px;
  height: 24px;
  padding: 0;
  border: 0;
  border-radius: var(--dsw-radius-sm);
  background: transparent;
  color: var(--dsw-alias-label-secondary);
  opacity: 0;
  cursor: pointer;
}
.msc-tg-dayhead:hover .msc-tg-addday,
.msc-tg-addday:focus-visible { opacity: 1; }
.msc-tg-addday:hover { background: var(--dsw-alias-interactive-bg-hover); color: var(--dsw-alias-label-primary); }
.msc-tg-weekday {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.msc-tg-daynum-lg {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 22px;
  height: 22px;
  padding: 0 2px;
  border-radius: 999px;
  font-size: 13px;
  font-weight: 500;
  font-variant-numeric: tabular-nums;
}
.msc-tg-dayhead[data-today='true'] .msc-tg-daynum-lg {
  background: var(--dsw-alias-brand-primary);
  color: var(--dsw-alias-label-primary-foreground);
}
.msc-tg-allday {
  display: grid;
  min-height: 34px;
  border-bottom: 0.5px solid var(--dsw-alias-border-l1);
  background: var(--dsw-alias-bg-base);
}
.msc-tg-allday-label {
  display: flex;
  align-items: flex-start;
  justify-content: flex-end;
  padding: 8px 8px 0 0;
  border-right: 0.5px solid var(--dsw-alias-border-l1);
  color: var(--dsw-alias-label-secondary);
  font-size: 10px;
  line-height: 1.4;
}
.msc-tg-allday-cell {
  display: flex;
  flex-direction: column;
  gap: 3px;
  min-width: 0;
  min-height: 34px;
  box-sizing: border-box;
  padding: 4px;
  border-left: 0.5px solid var(--dsw-alias-border-l1);
  cursor: copy;
}
.msc-tg-allday-cell:hover { background: var(--dsw-alias-interactive-bg-hover); }
.msc-tg-allday-add {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  align-self: flex-start;
  width: 24px;
  height: 24px;
  padding: 0;
  border: 0;
  border-radius: var(--dsw-radius-sm);
  background: transparent;
  color: var(--dsw-alias-label-secondary);
  opacity: 0.55;
  cursor: pointer;
}
.msc-tg-allday-add:hover,
.msc-tg-allday-add:focus-visible {
  opacity: 1;
  background: var(--dsw-alias-interactive-bg-hover);
  color: var(--dsw-alias-label-primary);
}
.msc-allday-event {
  display: flex;
  align-items: center;
  gap: 3px;
  width: 100%;
  min-width: 0;
  box-sizing: border-box;
  padding: 2px 5px;
  border: 0;
  border-left: 3px solid var(--msc-accent);
  border-radius: 4px;
  background: var(--dsw-alias-bg-layer-2);
  color: var(--dsw-alias-label-primary);
  font: inherit;
  font-size: 11px;
  line-height: 1.35;
  text-align: left;
  cursor: pointer;
}
.msc-allday-event:hover { background: var(--dsw-alias-interactive-bg-hover); }
.msc-allday-title {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.msc-tg-body { display: grid; }
.msc-tg-gutter {
  position: relative;
  border-right: 0.5px solid var(--dsw-alias-border-l1);
}
.msc-tg-hourlabel {
  position: absolute;
  right: 7px;
  color: var(--dsw-alias-label-secondary);
  font-size: 10px;
  line-height: 1;
  font-variant-numeric: tabular-nums;
  pointer-events: none;
}
.msc-tg-col {
  position: relative;
  min-width: 0;
  border-left: 0.5px solid var(--dsw-alias-border-l1);
  background-image: linear-gradient(to bottom, var(--dsw-alias-border-l1) 1px, transparent 1px);
  cursor: copy;
}
.msc-tg-event {
  position: absolute;
  z-index: 2;
  display: flex;
  flex-direction: column;
  gap: 1px;
  box-sizing: border-box;
  padding: 3px 5px;
  border: 0.5px solid var(--dsw-alias-border-l2);
  border-left: 3px solid var(--msc-accent);
  border-radius: 5px;
  background: var(--dsw-alias-bg-layer-2);
  color: var(--dsw-alias-label-primary);
  font: inherit;
  text-align: left;
  overflow: hidden;
  cursor: pointer;
}
.msc-tg-event:hover {
  z-index: 4;
  background: var(--dsw-alias-interactive-bg-hover);
  border-color: var(--dsw-alias-border-l4);
}
.msc-tg-event-time {
  flex: none;
  color: var(--dsw-alias-label-secondary);
  font-size: 10px;
  line-height: 1.25;
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}
.msc-tg-event-title {
  display: flex;
  align-items: center;
  gap: 3px;
  min-width: 0;
  font-size: 12px;
  font-weight: 500;
  line-height: 1.3;
}
.msc-tg-event-titletext {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.msc-tg-event-place {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  color: var(--dsw-alias-label-secondary);
  font-size: 10px;
  line-height: 1.3;
}
.msc-nowline {
  position: absolute;
  z-index: 3;
  left: 0;
  right: 0;
  height: 0;
  border-top: 1.5px solid var(--dsw-alias-state-error-primary);
  pointer-events: none;
}
.msc-nowline::before {
  content: '';
  position: absolute;
  left: -4px;
  top: -4px;
  width: 6px;
  height: 6px;
  border-radius: 999px;
  background: var(--dsw-alias-state-error-primary);
}
.msc-day {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 292px;
  gap: 14px;
  align-items: start;
}
.msc-day-main { min-width: 0; }
.msc-day-side {
  display: flex;
  flex-direction: column;
  gap: 10px;
  box-sizing: border-box;
  padding: 14px;
  border: 0.5px solid var(--dsw-alias-border-l1);
  border-radius: var(--dsw-radius-md);
  background: var(--dsw-alias-bg-layer-1);
}
.msc-side-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}
.msc-side-title {
  margin: 0;
  font-size: 13px;
  font-weight: 500;
}
.msc-agenda-list {
  display: flex;
  flex-direction: column;
  gap: 6px;
  margin: 0;
  padding: 0;
  list-style: none;
}
.msc-agenda-item {
  display: flex;
  align-items: flex-start;
  gap: 9px;
  width: 100%;
  box-sizing: border-box;
  padding: 8px;
  border: 0.5px solid var(--dsw-alias-border-l1);
  border-radius: var(--dsw-radius-sm);
  background: var(--dsw-alias-bg-base);
  color: var(--dsw-alias-label-primary);
  font: inherit;
  text-align: left;
  cursor: pointer;
}
.msc-agenda-item:hover { background: var(--dsw-alias-interactive-bg-hover); }
.msc-agenda-time {
  flex: none;
  width: 79px;
  color: var(--dsw-alias-label-secondary);
  font-size: 10px;
  line-height: 1.45;
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}
.msc-agenda-body { min-width: 0; }
.msc-agenda-title {
  display: block;
  overflow: hidden;
  text-overflow: ellipsis;
  font-size: 12px;
  font-weight: 500;
  line-height: 1.4;
}
.msc-agenda-meta {
  display: flex;
  align-items: center;
  gap: 6px;
  min-width: 0;
  margin-top: 2px;
  overflow: hidden;
  color: var(--dsw-alias-label-secondary);
  font-size: 10px;
  line-height: 1.4;
}
.msc-agenda-location {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.msc-source-badge {
  display: inline-flex;
  align-items: center;
  padding: 0 5px;
  border: 0.5px solid var(--dsw-alias-border-l1);
  border-radius: 999px;
  background: var(--dsw-alias-bg-layer-2);
  color: var(--dsw-alias-label-secondary);
  font-size: 10px;
  line-height: 1.5;
  white-space: nowrap;
}
.msc-source-badge[data-category] {
  border-left: 2px solid var(--msc-accent, var(--dsw-alias-border-l2));
  padding-left: 6px;
}
.msc-agenda-empty {
  padding: 14px 10px;
  border: 0.5px dashed var(--dsw-alias-border-l3);
  border-radius: var(--dsw-radius-sm);
  color: var(--dsw-alias-label-secondary);
  font-size: 11px;
  line-height: 1.55;
  text-align: center;
}
.msc-footnote {
  margin: 2px 0 0;
  font-size: 10px;
  line-height: 1.5;
  color: var(--dsw-alias-label-secondary);
}
.msc-modal-backdrop {
  position: fixed;
  inset: 0;
  z-index: 1000;
  display: flex;
  align-items: center;
  justify-content: center;
  box-sizing: border-box;
  padding: 22px;
  background: var(--dsw-alias-bg-mask-1, rgb(0 0 0 / 0.42));
}
.msc-modal {
  display: flex;
  flex-direction: column;
  width: min(560px, 100%);
  max-height: min(88vh, 780px);
  overflow: auto;
  border: 0.5px solid var(--dsw-alias-border-l2);
  border-radius: var(--dsw-radius-md);
  background: var(--dsw-alias-bg-layer-2);
  color: var(--dsw-alias-label-primary);
}
.msc-modal-head {
  position: sticky;
  top: 0;
  z-index: 2;
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
  padding: 16px 18px 12px;
  border-bottom: 0.5px solid var(--dsw-alias-border-l1);
  background: var(--dsw-alias-bg-layer-2);
}
.msc-modal-titlewrap { min-width: 0; }
.msc-modal-title {
  margin: 0;
  font-size: 16px;
  font-weight: 500;
  line-height: 1.4;
}
.msc-modal-sub {
  display: flex;
  align-items: center;
  gap: 6px;
  margin: 5px 0 0;
  color: var(--dsw-alias-label-secondary);
  font-size: 11px;
  line-height: 1.45;
}
.msc-modal-body {
  display: flex;
  flex-direction: column;
  gap: 12px;
  padding: 14px 18px 18px;
}
.msc-form-grid {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
  gap: 12px;
}
.msc-field {
  display: flex;
  flex-direction: column;
  gap: 5px;
  min-width: 0;
}
.msc-field-wide { grid-column: 1 / -1; }
.msc-label {
  color: var(--dsw-alias-label-secondary);
  font-size: 11px;
  line-height: 1.4;
}
.msc-input,
.msc-select,
.msc-textarea {
  width: 100%;
  box-sizing: border-box;
  padding: 8px 10px;
  border: 0.5px solid var(--dsw-alias-border-l4);
  border-radius: var(--dsw-radius-sm);
  background: var(--dsw-alias-bg-base);
  color: var(--dsw-alias-label-primary);
  font: inherit;
  font-size: 13px;
  line-height: 1.4;
}
.msc-input::placeholder,
.msc-textarea::placeholder { color: var(--dsw-alias-label-secondary); }
.msc-textarea {
  min-height: 76px;
  resize: vertical;
  line-height: 1.5;
}
.msc-checkline {
  display: flex;
  align-items: center;
  gap: 8px;
  min-height: 32px;
  color: var(--dsw-alias-label-primary);
  font-size: 12px;
  line-height: 1.4;
}
.msc-checkbox {
  width: 15px;
  height: 15px;
  margin: 0;
  accent-color: var(--dsw-alias-brand-primary);
  cursor: pointer;
}
.msc-hint {
  margin: 0;
  color: var(--dsw-alias-label-secondary);
  font-size: 10px;
  line-height: 1.5;
}
.msc-form-error {
  box-sizing: border-box;
  padding: 8px 10px;
  border: 0.5px solid var(--dsw-alias-state-error-primary);
  border-radius: var(--dsw-radius-sm);
  background: var(--dsw-alias-bg-layer-1);
  color: var(--dsw-alias-state-error-primary);
  font-size: 11px;
  line-height: 1.5;
}
.msc-modal-actions {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  flex-wrap: wrap;
  padding-top: 2px;
}
.msc-modal-actions-right {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-left: auto;
}
.msc-delete-confirm {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
  color: var(--dsw-alias-label-secondary);
  font-size: 11px;
}
.msc-visually-hidden {
  position: absolute;
  width: 1px;
  height: 1px;
  padding: 0;
  margin: -1px;
  overflow: hidden;
  clip: rect(0, 0, 0, 0);
  white-space: nowrap;
  border: 0;
}
.msc-page button:focus-visible,
.msc-page input:focus-visible,
.msc-page select:focus-visible,
.msc-page textarea:focus-visible,
.msc-modal button:focus-visible,
.msc-modal input:focus-visible,
.msc-modal select:focus-visible,
.msc-modal textarea:focus-visible {
  outline: var(--dsw-focus-ring-width, 2px) solid var(--dsw-alias-brand-primary);
  outline-offset: 1px;
}
@media (max-width: 900px) {
  .msc-day { grid-template-columns: minmax(0, 1fr); }
  .msc-day-side { order: -1; }
  .msc-agenda-list { display: grid; grid-template-columns: repeat(auto-fit, minmax(190px, 1fr)); }
}
@media (max-width: 720px) {
  .msc-scroll { padding: 18px 12px 28px; }
  .msc-header { flex-direction: column; align-items: stretch; gap: 10px; }
  .msc-header-actions { justify-content: flex-end; }
  .msc-title { font-size: 20px; }
  .msc-toolbar { gap: 8px; }
  .msc-period { order: 3; flex-basis: 100%; margin-left: 0; }
  .msc-viewswitch { margin-left: auto; }
  .msc-month-grid { grid-template-rows: repeat(6, minmax(92px, 1fr)); }
  .msc-month-cell { min-height: 92px; padding: 3px; }
  .msc-month-cellhead { gap: 2px; }
  .msc-add-mini { width: 20px; height: 20px; }
  .msc-month-event { font-size: 10px; padding: 2px 3px 2px 4px; gap: 3px; }
  .msc-chip-time { display: none; }
  .msc-month-weekday { padding: 6px 4px; font-size: 10px; }
  .msc-daynum { min-width: 24px; height: 24px; font-size: 11px; }
  .msc-form-grid { grid-template-columns: minmax(0, 1fr); }
  .msc-modal-backdrop { padding: 10px; align-items: flex-end; }
  .msc-modal { max-height: 92vh; }
}
@media (hover: none) {
  .msc-add-mini { opacity: 0.55; }
  .msc-tg-addday { opacity: 0.55; }
}
@media (max-width: 420px) {
  .msc-add-mini { display: none; }
}
@media (prefers-reduced-motion: reduce) {
  .msc-btn, .msc-icon-btn { transition: none; }
}
`

    const ERROR_KEYS = {
      'my-schedule/invalid-title': 'invalidField',
      'my-schedule/invalid-field': 'invalidField',
      'my-schedule/invalid-date': 'invalidDate',
      'my-schedule/invalid-time': 'invalidTime',
      'my-schedule/invalid-category': 'invalidField',
      'my-schedule/invalid-id': 'unknownId',
      'my-schedule/unknown-id': 'unknownId',
      'my-schedule/bad-request': 'badRequest',
      'my-schedule/body-too-large': 'tooLarge',
      'my-schedule/internal': 'internalError',
      'my-schedule/unknown-action': 'internalError',
    }

    const CATEGORY_KEYS = {
      work: 'categoryWork',
      meeting: 'categoryMeeting',
      personal: 'categoryPersonal',
      reminder: 'categoryReminder',
    }

    function padNumber(value) {
      return String(value).padStart(2, '0')
    }

    function dateKey(date) {
      return `${String(date.getFullYear()).padStart(4, '0')}-${padNumber(date.getMonth() + 1)}-${padNumber(date.getDate())}`
    }

    function parseDateKey(value) {
      const [year, month, day] = value.split('-').map(Number)
      return new Date(year, month - 1, day)
    }

    function startOfDay(value) {
      return new Date(value.getFullYear(), value.getMonth(), value.getDate())
    }

    function addDays(value, amount) {
      const next = new Date(value.getFullYear(), value.getMonth(), value.getDate())
      next.setDate(next.getDate() + amount)
      return next
    }

    function addMonths(value, amount) {
      const target = new Date(value.getFullYear(), value.getMonth() + amount, 1)
      const lastDay = new Date(target.getFullYear(), target.getMonth() + 1, 0).getDate()
      target.setDate(Math.min(value.getDate(), lastDay))
      return target
    }

    function startOfWeek(value) {
      const day = (value.getDay() + 6) % 7
      return addDays(startOfDay(value), -day)
    }

    function monthDays(value) {
      const first = new Date(value.getFullYear(), value.getMonth(), 1)
      const gridStart = startOfWeek(first)
      return Array.from({ length: 42 }, (_, index) => addDays(gridStart, index))
    }

    function minutesOf(value) {
      if (typeof value !== 'string' || value === '') return null
      const [hours, minutes] = value.split(':').map(Number)
      if (!Number.isFinite(hours) || !Number.isFinite(minutes)) return null
      return hours * 60 + minutes
    }

    function timeOf(value) {
      return `${padNumber(Math.floor(value / 60))}:${padNumber(value % 60)}`
    }

    function eventStartMinutes(event) {
      return minutesOf(event.startTime) ?? 0
    }

    function eventEndMinutes(event) {
      const start = eventStartMinutes(event)
      const end = minutesOf(event.endTime)
      return end !== null && end > start ? end : Math.min(DAY_MINUTES, start + 60)
    }

    function eventSpan(event, t) {
      if (event.startTime === null) return t('allDay')
      return event.endTime === null ? event.startTime : `${event.startTime}–${event.endTime}`
    }

    function compareEvents(left, right) {
      if (left.date !== right.date) return left.date < right.date ? -1 : 1
      if (left.startTime === null && right.startTime !== null) return -1
      if (left.startTime !== null && right.startTime === null) return 1
      if (left.startTime !== right.startTime) return left.startTime < right.startTime ? -1 : 1
      return String(left.createdAt).localeCompare(String(right.createdAt))
    }

    function readLanguage() {
      if (typeof document !== 'undefined') {
        const language = document.documentElement?.lang
        if (typeof language === 'string' && language.trim() !== '') return language
      }
      return 'zh-CN'
    }

    function useLanguage() {
      const [language, setLanguage] = useState(readLanguage)
      useEffect(() => {
        if (typeof MutationObserver !== 'function' || typeof document === 'undefined') return undefined
        const observer = new MutationObserver(() => setLanguage(readLanguage()))
        observer.observe(document.documentElement, { attributes: true, attributeFilter: ['lang'] })
        return () => observer.disconnect()
      }, [])
      return language
    }

    function localeDate(date, language, options) {
      try {
        return new Intl.DateTimeFormat(language, options).format(date)
      } catch {
        return new Intl.DateTimeFormat(undefined, options).format(date)
      }
    }

    function weekdayShort(date, language) {
      return localeDate(date, language, { weekday: 'short' })
    }

    function monthTitle(date, language) {
      return localeDate(date, language, { year: 'numeric', month: 'long' })
    }

    function dayTitle(date, language) {
      return `${localeDate(date, language, { year: 'numeric', month: 'long', day: 'numeric' })} ${weekdayShort(date, language)}`
    }

    function weekTitle(date, language) {
      const start = startOfWeek(date)
      const end = addDays(start, 6)
      const left = localeDate(start, language, { year: 'numeric', month: 'short', day: 'numeric' })
      const right = start.getFullYear() === end.getFullYear()
        ? localeDate(end, language, { month: 'short', day: 'numeric' })
        : localeDate(end, language, { year: 'numeric', month: 'short', day: 'numeric' })
      return `${left} – ${right}`
    }

    function fullDate(date, language) {
      return localeDate(date, language, { year: 'numeric', month: 'long', day: 'numeric', weekday: 'long' })
    }

    function suggestedStart(date) {
      const now = new Date()
      if (dateKey(date) === dateKey(now)) {
        const rounded = Math.ceil((now.getHours() * 60 + now.getMinutes()) / 30) * 30
        return timeOf(Math.min(23 * 60, rounded))
      }
      return '09:00'
    }

    function defaultEnd(start) {
      const startMinutes = minutesOf(start) ?? 9 * 60
      const end = Math.min(23 * 60 + 59, startMinutes + 60)
      return timeOf(end > startMinutes ? end : Math.min(23 * 60 + 59, startMinutes + 30))
    }

    function routeUrl() {
      return new URL(STATE_ROUTE, document.baseURI).href
    }

    function httpFailure(status) {
      const failure = new Error(`HTTP ${String(status)}`)
      failure.status = status
      return failure
    }

    function failureOf(error, status) {
      const record = typeof error === 'object' && error !== null ? error : {}
      const failure = new Error(typeof record.message === 'string' ? record.message : `HTTP ${String(status)}`)
      if (typeof record.code === 'string') failure.code = record.code
      failure.status = status
      return failure
    }

    async function requestState(init) {
      const response = await fetch(routeUrl(), {
        method: init?.method ?? 'GET',
        credentials: 'include',
        cache: 'no-store',
        ...(init?.body === undefined
          ? {}
          : { headers: { 'content-type': 'application/json' }, body: init.body }),
      })
      const text = await response.text()
      let payload
      try {
        payload = JSON.parse(text)
      } catch {
        throw httpFailure(response.status)
      }
      if (payload?.ok === false) throw failureOf(payload.error, response.status)
      if (!response.ok) throw httpFailure(response.status)
      return payload
    }

    function describeError(error, t) {
      const code = error?.code
      if (typeof code === 'string' && ERROR_KEYS[code] !== undefined) return t(ERROR_KEYS[code])
      if (typeof error?.status === 'number') return t('httpError', { status: error.status })
      if (error instanceof TypeError) return t('networkError')
      return error instanceof Error ? error.message : String(error)
    }

    function layoutTimedEvents(events) {
      const items = events
        .filter(event => event.startTime !== null)
        .map((event) => {
          const startMin = eventStartMinutes(event)
          return {
            event,
            startMin,
            endMin: Math.max(startMin + 15, eventEndMinutes(event)),
          }
        })
        .sort((left, right) => left.startMin - right.startMin || left.endMin - right.endMin)
      const clusters = []
      let cluster = null
      for (const item of items) {
        if (cluster === null || item.startMin >= cluster.endMin) {
          cluster = { items: [], endMin: item.endMin }
          clusters.push(cluster)
        }
        cluster.items.push(item)
        cluster.endMin = Math.max(cluster.endMin, item.endMin)
      }
      const result = []
      for (const current of clusters) {
        const lanes = []
        for (const item of current.items) {
          let lane = lanes.findIndex(end => end <= item.startMin)
          if (lane === -1) {
            lane = lanes.length
            lanes.push(item.endMin)
          } else {
            lanes[lane] = item.endMin
          }
          item.lane = lane
        }
        for (const item of current.items) {
          item.laneCount = Math.max(1, lanes.length)
          result.push(item)
        }
      }
      return result
    }

    function CalendarIcon({ size = 16 }) {
      return h('svg', {
        width: size,
        height: size,
        viewBox: '0 0 24 24',
        fill: 'none',
        'aria-hidden': true,
        focusable: false,
        style: { display: 'block' },
      },
      h('rect', { x: 3.5, y: 5.2, width: 17, height: 15.3, rx: 2.5, stroke: 'currentColor', strokeWidth: 1.6 }),
      h('path', { d: 'M3.5 9.5h17', stroke: 'currentColor', strokeWidth: 1.6 }),
      h('path', { d: 'M8 3.3v3.4M16 3.3v3.4', stroke: 'currentColor', strokeWidth: 1.6, strokeLinecap: 'round' }))
    }

    function PlusIcon({ size = 14 }) {
      return h('svg', {
        width: size,
        height: size,
        viewBox: '0 0 16 16',
        fill: 'none',
        'aria-hidden': true,
        focusable: false,
        style: { display: 'block' },
      },
      h('path', { d: 'M8 3v10M3 8h10', stroke: 'currentColor', strokeWidth: 1.6, strokeLinecap: 'round' }))
    }

    function ChatMark({ size = 10 }) {
      return h('svg', {
        width: size,
        height: size,
        viewBox: '0 0 12 12',
        fill: 'none',
        'aria-hidden': true,
        focusable: false,
        className: 'msc-chat-mark',
      },
      h('path', {
        d: 'M2.2 2.6h7.6v5.1H5.2L3.4 9.2V7.7H2.2V2.6Z',
        stroke: 'currentColor',
        strokeWidth: 1.1,
        strokeLinejoin: 'round',
      }))
    }

    function ChevronIcon({ direction = 'left', size = 14 }) {
      const path = direction === 'left' ? 'M10 3.5 5.5 8l4.5 4.5' : 'M6 3.5 10.5 8 6 12.5'
      return h('svg', {
        width: size,
        height: size,
        viewBox: '0 0 16 16',
        fill: 'none',
        'aria-hidden': true,
        focusable: false,
        style: { display: 'block' },
      },
      h('path', { d: path, stroke: 'currentColor', strokeWidth: 1.6, strokeLinecap: 'round', strokeLinejoin: 'round' }))
    }

    function RefreshIcon({ size = 14 }) {
      return h('svg', {
        width: size,
        height: size,
        viewBox: '0 0 16 16',
        fill: 'none',
        'aria-hidden': true,
        focusable: false,
        style: { display: 'block' },
      },
      h('path', {
        d: 'M13 8a5 5 0 1 1-1.5-3.6M13 3v4H9',
        stroke: 'currentColor',
        strokeWidth: 1.5,
        strokeLinecap: 'round',
        strokeLinejoin: 'round',
      }))
    }

    function CloseIcon({ size = 16 }) {
      return h('svg', {
        width: size,
        height: size,
        viewBox: '0 0 16 16',
        fill: 'none',
        'aria-hidden': true,
        focusable: false,
        style: { display: 'block' },
      },
      h('path', { d: 'M4 4l8 8M12 4l-8 8', stroke: 'currentColor', strokeWidth: 1.5, strokeLinecap: 'round' }))
    }

    function TrashIcon({ size = 13 }) {
      return h('svg', {
        width: size,
        height: size,
        viewBox: '0 0 16 16',
        fill: 'none',
        'aria-hidden': true,
        focusable: false,
        style: { display: 'block' },
      },
      h('path', { d: 'M3 4.5h10M6 4.5V3h4v1.5M4.5 4.5l.6 8h5.8l.6-8', stroke: 'currentColor', strokeWidth: 1.4, strokeLinecap: 'round', strokeLinejoin: 'round' }))
    }

    function ScheduleIcon({ size }) {
      const edge = typeof size === 'number' && Number.isFinite(size) && size > 0 ? size : 20
      return h('svg', {
        width: edge,
        height: edge,
        viewBox: '0 0 24 24',
        fill: 'none',
        'aria-hidden': true,
        focusable: false,
        style: { display: 'block' },
      },
      h('rect', { x: 3.4, y: 5, width: 17.2, height: 15.7, rx: 2.6, stroke: 'currentColor', strokeWidth: 1.6 }),
      h('path', { d: 'M3.4 9.4h17.2', stroke: 'currentColor', strokeWidth: 1.6 }),
      h('path', { d: 'M8 3.1v3.6M16 3.1v3.6', stroke: 'currentColor', strokeWidth: 1.6, strokeLinecap: 'round' }),
      h('circle', { cx: 8.2, cy: 13.1, r: 1, fill: 'currentColor' }),
      h('circle', { cx: 12, cy: 13.1, r: 1, fill: 'currentColor' }),
      h('circle', { cx: 15.8, cy: 13.1, r: 1, fill: 'currentColor' }),
      h('circle', { cx: 8.2, cy: 16.7, r: 1, fill: 'currentColor' }),
      h('circle', { cx: 12, cy: 16.7, r: 1, fill: 'currentColor' }))
    }

    function CalendarToolbar({ mode, period, t, onModeChange, onShift, onToday }) {
      const previousLabel = mode === 'month' ? t('previousMonth') : mode === 'week' ? t('previousWeek') : t('previousDay')
      const nextLabel = mode === 'month' ? t('nextMonth') : mode === 'week' ? t('nextWeek') : t('nextDay')
      return h('div', { className: 'msc-toolbar' },
        h('div', { className: 'msc-nav' },
          h('button', {
            type: 'button',
            className: 'msc-icon-btn',
            title: previousLabel,
            'aria-label': previousLabel,
            onClick: () => onShift(-1),
          }, h(ChevronIcon, { direction: 'left' })),
          h('button', {
            type: 'button',
            className: 'msc-today-btn',
            onClick: onToday,
          }, t('today')),
          h('button', {
            type: 'button',
            className: 'msc-icon-btn',
            title: nextLabel,
            'aria-label': nextLabel,
            onClick: () => onShift(1),
          }, h(ChevronIcon, { direction: 'right' }))),
        h('h2', { className: 'msc-period' }, period),
        h('div', { className: 'msc-viewswitch', role: 'group', 'aria-label': t('viewLabel') },
          h('button', {
            type: 'button',
            className: 'msc-viewbtn',
            'aria-pressed': mode === 'day',
            onClick: () => onModeChange('day'),
          }, t('viewDay')),
          h('button', {
            type: 'button',
            className: 'msc-viewbtn',
            'aria-pressed': mode === 'week',
            onClick: () => onModeChange('week'),
          }, t('viewWeek')),
          h('button', {
            type: 'button',
            className: 'msc-viewbtn',
            'aria-pressed': mode === 'month',
            onClick: () => onModeChange('month'),
          }, t('viewMonth'))))
    }

    function MonthView({ anchor, days, eventsByDate, language, todayKey, t, onOpenDay, onOpenEvent, onCreate }) {
      const weekdays = useMemo(() => Array.from({ length: 7 }, (_, index) => weekdayShort(addDays(new Date(2024, 0, 1), index), language)), [language])
      const monthLabel = monthTitle(anchor, language)
      const gridRef = useRef(null)
      const [focusKey, setFocusKey] = useState(() => (days.some(day => dateKey(day) === todayKey) ? todayKey : dateKey(days[0])))
      const rovingKey = days.some(day => dateKey(day) === focusKey) ? focusKey : dateKey(days[0])

      const moveDayFocus = (event, day) => {
        const currentIndex = days.findIndex(item => dateKey(item) === dateKey(day))
        if (currentIndex < 0) return
        const rowStart = currentIndex - (currentIndex % 7)
        let nextIndex = currentIndex
        if (event.key === 'ArrowLeft') nextIndex = currentIndex - 1
        else if (event.key === 'ArrowRight') nextIndex = currentIndex + 1
        else if (event.key === 'ArrowUp') nextIndex = currentIndex - 7
        else if (event.key === 'ArrowDown') nextIndex = currentIndex + 7
        else if (event.key === 'Home') nextIndex = rowStart
        else if (event.key === 'End') nextIndex = rowStart + 6
        else return
        if (nextIndex < 0 || nextIndex >= days.length) {
          event.preventDefault()
          return
        }
        event.preventDefault()
        const target = days[nextIndex]
        const targetKey = dateKey(target)
        setFocusKey(targetKey)
        requestAnimationFrame(() => {
          const node = gridRef.current?.querySelector(`[data-month-date="${targetKey}"]`)
          if (typeof node?.focus === 'function') node.focus()
        })
      }

      return h('div', { className: 'msc-month' },
        h('div', { className: 'msc-month-weekdays' },
          weekdays.map((label, index) => h('div', { key: `weekday-${String(index)}`, className: 'msc-month-weekday' }, label))),
        h('div', {
          className: 'msc-month-grid',
          ref: gridRef,
          role: 'group',
          'aria-label': t('monthGridLabel', { month: monthLabel }),
        },
          days.map((day) => {
            const key = dateKey(day)
            const events = eventsByDate.get(key) ?? []
            const outside = day.getMonth() !== anchor.getMonth()
            const label = fullDate(day, language)
            return h('div', {
              key,
              className: 'msc-month-cell',
              'data-outside': outside || undefined,
              'data-today': key === todayKey || undefined,
            },
            h('div', { className: 'msc-month-cellhead' },
              h('button', {
                type: 'button',
                className: 'msc-daynum',
                tabIndex: key === rovingKey ? 0 : -1,
                'data-month-date': key,
                title: t('openDayView', { date: label }),
                'aria-label': t('openDayView', { date: label }),
                onFocus: () => setFocusKey(key),
                onKeyDown: event => moveDayFocus(event, day),
                onClick: () => onOpenDay(day),
              }, day.getDate()),
              h('button', {
                type: 'button',
                className: 'msc-add-mini',
                tabIndex: -1,
                title: t('addOnDate', { date: label }),
                'aria-label': t('addOnDate', { date: label }),
                onClick: () => onCreate(key),
              }, h(PlusIcon, { size: 12 }))),
            h('div', { className: 'msc-month-events' },
              events.slice(0, 3).map((event) => {
                const categoryLabel = t(CATEGORY_KEYS[event.category] ?? 'categoryPersonal')
                const sourceLabel = event.source === 'chat' ? ` · ${t('sourceChat')}` : ''
                return h('button', {
                  key: event.id,
                  type: 'button',
                  className: 'msc-month-event msc-event',
                  'data-category': event.category,
                  'aria-label': `${eventSpan(event, t)} ${event.title} · ${categoryLabel}${sourceLabel}`,
                  title: `${eventSpan(event, t)} ${event.title} · ${categoryLabel}${sourceLabel}`,
                  onClick: () => onOpenEvent(event),
                },
                event.source === 'chat' ? h(ChatMark) : null,
                event.startTime === null ? null : h('span', { className: 'msc-chip-time' }, event.startTime),
                h('span', { className: 'msc-chip-title' }, event.title))
              }),
              events.length > 3
                ? h('button', {
                  type: 'button',
                  className: 'msc-more-events',
                  onClick: () => onOpenDay(day),
                }, t('moreEvents', { count: events.length - 3 }))
                : null))
          })))
    }

    function TimeGrid({
      days, eventsByDate, language, todayKey, now, t, singleDay, onOpenDay, onOpenEvent, onCreateAt, onCreateAllDay,
    }) {
      const scrollRef = useRef(null)
      const bodyHeight = DAY_MINUTES / 60 * HOUR_HEIGHT
      const gridTemplateColumns = `58px repeat(${String(days.length)}, minmax(0, 1fr))`
      const layout = useMemo(() => {
        const byDay = new Map()
        const allDay = new Map()
        for (const day of days) {
          const key = dateKey(day)
          const events = eventsByDate.get(key) ?? []
          byDay.set(key, layoutTimedEvents(events))
          allDay.set(key, events.filter(event => event.startTime === null))
        }
        return { byDay, allDay }
      }, [days, eventsByDate])
      const firstDayKey = days.length > 0 ? dateKey(days[0]) : ''

      useEffect(() => {
        const scroll = scrollRef.current
        if (scroll === null) return undefined
        const head = scroll.querySelector('.msc-tg-sticky')
        const headHeight = head?.offsetHeight ?? 0
        let firstMinute = null
        for (const items of layout.byDay.values()) {
          for (const item of items) {
            if (firstMinute === null || item.startMin < firstMinute) firstMinute = item.startMin
          }
        }
        const targetMinute = firstMinute === null ? 7 * 60 : Math.max(0, firstMinute - 60)
        const frame = requestAnimationFrame(() => {
          scroll.scrollTop = Math.max(0, headHeight + (targetMinute / DAY_MINUTES) * bodyHeight - 8)
        })
        return () => cancelAnimationFrame(frame)
      // The scroll position is reset when the visible range changes, not when a refresh changes event data.
      }, [firstDayKey, days.length, bodyHeight])

      const nowMinutes = now.getHours() * 60 + now.getMinutes()

      return h('div', {
        className: 'msc-timegrid',
        'data-days': days.length,
        role: 'group',
        'aria-label': singleDay ? t('dayGridLabel') : t('weekGridLabel'),
      },
      h('div', { className: 'msc-tg-scroll', ref: scrollRef },
        h('div', { className: 'msc-tg-inner' },
          h('div', { className: 'msc-tg-sticky' },
            h('div', { className: 'msc-tg-head', style: { gridTemplateColumns } },
              h('div', { className: 'msc-tg-corner', 'aria-hidden': true }, h(CalendarIcon, { size: 14 })),
              days.map((day) => {
                const key = dateKey(day)
                const dayLabel = fullDate(day, language)
                return h('div', {
                  key: `head-${key}`,
                  className: 'msc-tg-dayhead',
                  'data-today': key === todayKey || undefined,
                },
                h('button', {
                  type: 'button',
                  className: 'msc-tg-daylabel',
                  title: t('openDayView', { date: dayLabel }),
                  onClick: () => onOpenDay(day),
                },
                h('span', { className: 'msc-tg-weekday' }, weekdayShort(day, language)),
                h('span', { className: 'msc-tg-daynum-lg' }, day.getDate())),
                h('button', {
                  type: 'button',
                  className: 'msc-tg-addday',
                  title: t('addAtTime', { time: '09:00' }),
                  'aria-label': t('addAtTime', { time: '09:00' }),
                  onClick: () => onCreateAt(key, '09:00'),
                }, h(PlusIcon, { size: 12 })))
              })),
            h('div', { className: 'msc-tg-allday', style: { gridTemplateColumns } },
              h('div', { className: 'msc-tg-allday-label' }, t('allDay')),
              days.map(day => {
                const key = dateKey(day)
                const items = layout.allDay.get(key) ?? []
                return h('div', {
                  key: `all-day-${key}`,
                  className: 'msc-tg-allday-cell',
                  title: t('addAllDay', { date: fullDate(day, language) }),
                  onClick: () => onCreateAllDay(key),
                },
                items.length === 0
                  ? h('button', {
                    type: 'button',
                    className: 'msc-tg-allday-add',
                    title: t('addAllDay', { date: fullDate(day, language) }),
                    'aria-label': t('addAllDay', { date: fullDate(day, language) }),
                    onClick: (clickEvent) => {
                      clickEvent.stopPropagation()
                      onCreateAllDay(key)
                    },
                  }, h(PlusIcon, { size: 12 }))
                  : null,
                items.map(event => h('button', {
                  key: event.id,
                  type: 'button',
                  className: 'msc-allday-event msc-event',
                  'data-category': event.category,
                  'aria-label': `${event.title} · ${t(CATEGORY_KEYS[event.category] ?? 'categoryPersonal')}${event.source === 'chat' ? ` · ${t('sourceChat')}` : ''}`,
                  title: `${event.title}${event.source === 'chat' ? ` · ${t('sourceChat')}` : ''}`,
                  onClick: (clickEvent) => {
                    clickEvent.stopPropagation()
                    onOpenEvent(event)
                  },
                },
                event.source === 'chat' ? h(ChatMark) : null,
                h('span', { className: 'msc-allday-title' }, event.title))))
              }))),
          h('div', { className: 'msc-tg-body', style: { height: `${String(bodyHeight)}px`, gridTemplateColumns } },
            h('div', { className: 'msc-tg-gutter', 'aria-hidden': true },
              Array.from({ length: 24 }, (_, hour) => h('span', {
                key: `hour-${String(hour)}`,
                className: 'msc-tg-hourlabel',
                style: { top: `${String(hour * HOUR_HEIGHT + 3)}px` },
              }, `${padNumber(hour)}:00`))),
            days.map(day => {
              const key = dateKey(day)
              const items = layout.byDay.get(key) ?? []
              return h('div', {
                key: `column-${key}`,
                className: 'msc-tg-col',
                style: {
                  backgroundSize: `100% ${String(HOUR_HEIGHT)}px`,
                  height: `${String(bodyHeight)}px`,
                },
                onClick: (clickEvent) => {
                  if (clickEvent.target.closest('.msc-tg-event')) return
                  const rect = clickEvent.currentTarget.getBoundingClientRect()
                  const raw = ((clickEvent.clientY - rect.top) / HOUR_HEIGHT) * 60
                  const rounded = Math.max(0, Math.min(23 * 60 + 30, Math.floor(raw / 30) * 30))
                  onCreateAt(key, timeOf(rounded))
                },
              },
              key === todayKey
                ? h('div', {
                  className: 'msc-nowline',
                  style: { top: `${String((nowMinutes / DAY_MINUTES) * 100)}%` },
                })
                : null,
              items.map((item) => {
                const displayHeight = Math.max(26, ((item.endMin - item.startMin) / 60) * HOUR_HEIGHT - 2)
                const width = 100 / item.laneCount
                const left = item.lane * width
                const categoryLabel = t(CATEGORY_KEYS[item.event.category] ?? 'categoryPersonal')
                const sourceLabel = item.event.source === 'chat' ? ` · ${t('sourceChat')}` : ''
                return h('button', {
                  key: item.event.id,
                  type: 'button',
                  className: 'msc-tg-event msc-event',
                  'data-category': item.event.category,
                  'aria-label': `${eventSpan(item.event, t)} ${item.event.title} · ${categoryLabel}${sourceLabel}`,
                  title: `${eventSpan(item.event, t)} ${item.event.title}${item.event.location ? ` · ${item.event.location}` : ''} · ${categoryLabel}${sourceLabel}`,
                  style: {
                    top: `${String((item.startMin / DAY_MINUTES) * 100)}%`,
                    height: `${String(Math.max((item.endMin - item.startMin) / DAY_MINUTES * 100, 1.8))}%`,
                    left: `calc(${String(left)}% + 2px)`,
                    width: `calc(${String(width)}% - 4px)`,
                    minHeight: '26px',
                    padding: displayHeight < 38 ? '2px 4px' : '3px 5px',
                  },
                  onClick: (clickEvent) => {
                    clickEvent.stopPropagation()
                    onOpenEvent(item.event)
                  },
                },
                displayHeight >= 38 ? h('span', { className: 'msc-tg-event-time' }, eventSpan(item.event, t)) : null,
                h('span', { className: 'msc-tg-event-title' },
                  item.event.source === 'chat' ? h(ChatMark) : null,
                  h('span', { className: 'msc-tg-event-titletext' }, item.event.title)),
                displayHeight >= 64 && item.event.location
                  ? h('span', { className: 'msc-tg-event-place' }, item.event.location)
                  : null)
              }))
            }))))
      )
    }

    function DayAgenda({ day, events, language, t, onOpenEvent, onCreate }) {
      const label = dayTitle(day, language)
      return h('aside', { className: 'msc-day-side', 'aria-label': t('dayAgenda') },
        h('div', { className: 'msc-side-head' },
          h('div', null,
            h('h3', { className: 'msc-side-title' }, t('dayAgenda')),
            h('p', { className: 'msc-hint' }, label)),
          h('button', {
            type: 'button',
            className: 'msc-icon-btn',
            title: t('newEvent'),
            'aria-label': t('newEvent'),
            onClick: () => onCreate(dateKey(day)),
          }, h(PlusIcon, { size: 15 }))),
        events.length === 0
          ? h('div', { className: 'msc-agenda-empty' }, t('dayEmpty'))
          : h('ol', { className: 'msc-agenda-list' },
            events.map((event) => {
              const categoryLabel = t(CATEGORY_KEYS[event.category] ?? 'categoryPersonal')
              return h('li', { key: event.id },
                h('button', {
                  type: 'button',
                  className: 'msc-agenda-item msc-event',
                  'data-category': event.category,
                  onClick: () => onOpenEvent(event),
                },
                h('span', { className: 'msc-agenda-time' }, eventSpan(event, t)),
                h('span', { className: 'msc-agenda-body' },
                  h('span', { className: 'msc-agenda-title' }, event.title),
                  h('span', { className: 'msc-agenda-meta' },
                    h('span', { className: 'msc-source-badge', 'data-category': event.category }, categoryLabel),
                    event.source === 'chat' ? h('span', { className: 'msc-source-badge' }, t('sourceChat')) : null,
                    event.location ? h('span', { className: 'msc-agenda-location' }, event.location) : null))))
            })))
    }

    function DayView({ day, events, eventsByDate, language, todayKey, now, t, onOpenDay, onOpenEvent, onCreateAt, onCreateAllDay, onCreate }) {
      return h('div', { className: 'msc-day' },
        h('div', { className: 'msc-day-main' },
          h(TimeGrid, {
            days: [day],
            eventsByDate,
            language,
            todayKey,
            now,
            t,
            singleDay: true,
            onOpenDay,
            onOpenEvent,
            onCreateAt,
            onCreateAllDay,
          })),
        h(DayAgenda, {
          day,
          events,
          language,
          t,
          onOpenEvent,
          onCreate,
        }))
    }

    function EventEditor({ t, initial, editing, busy, serverError, onClose, onSave, onDelete }) {
      const [draft, setDraft] = useState(() => ({ ...initial }))
      const [localError, setLocalError] = useState(null)
      const [confirmingDelete, setConfirmingDelete] = useState(false)
      const dialogRef = useRef(null)
      const confirmRef = useRef(null)
      const closeRef = useRef(onClose)
      const busyRef = useRef(busy)
      closeRef.current = onClose
      busyRef.current = busy

      useEffect(() => {
        const previous = typeof document !== 'undefined' ? document.activeElement : null
        const frame = requestAnimationFrame(() => {
          const target = dialogRef.current?.querySelector('[data-autofocus="true"]')
          if (typeof target?.focus === 'function') target.focus()
        })
        const onKeyDown = (event) => {
          if (event.key === 'Escape') {
            event.preventDefault()
            if (!busyRef.current) closeRef.current()
            return
          }
          if (event.key !== 'Tab' || dialogRef.current === null) return
          const focusables = Array.from(dialogRef.current.querySelectorAll(
            'button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
          )).filter(element => element.offsetParent !== null)
          if (focusables.length === 0) return
          const first = focusables[0]
          const last = focusables[focusables.length - 1]
          const active = document.activeElement
          if (event.shiftKey && (active === first || !dialogRef.current.contains(active))) {
            event.preventDefault()
            last.focus()
          } else if (!event.shiftKey && (active === last || !dialogRef.current.contains(active))) {
            event.preventDefault()
            first.focus()
          }
        }
        document.addEventListener('keydown', onKeyDown)
        return () => {
          cancelAnimationFrame(frame)
          document.removeEventListener('keydown', onKeyDown)
          if (previous !== null && previous.isConnected !== false && typeof previous.focus === 'function') previous.focus()
        }
      }, [])

      useEffect(() => {
        if (!confirmingDelete) return
        confirmRef.current?.focus()
      }, [confirmingDelete])

      const change = (patch) => {
        setDraft(current => ({ ...current, ...patch }))
        setLocalError(null)
      }

      const submit = (event) => {
        event.preventDefault()
        if (busy) return
        const title = draft.title.trim()
        if (title === '') {
          setLocalError(t('errorTitleRequired'))
          return
        }
        if (draft.date === '') {
          setLocalError(t('errorDateRequired'))
          return
        }
        if (!draft.allDay) {
          if (draft.startTime === '') {
            setLocalError(t('errorTimeRequired'))
            return
          }
          if (draft.endTime !== '' && draft.endTime <= draft.startTime) {
            setLocalError(t('errorEndAfterStart'))
            return
          }
        }
        onSave({
          title,
          date: draft.date,
          startTime: draft.allDay ? null : draft.startTime,
          endTime: draft.allDay ? null : (draft.endTime === '' ? null : draft.endTime),
          category: draft.category,
          location: draft.location.trim(),
          notes: draft.notes.trim(),
        })
      }

      const error = localError ?? serverError
      return h('div', {
        className: 'msc-modal-backdrop',
        onMouseDown: (event) => {
          if (event.target === event.currentTarget && !busy) onClose()
        },
      },
      h('div', {
        className: 'msc-modal',
        ref: dialogRef,
        role: 'dialog',
        'aria-modal': 'true',
        'aria-labelledby': 'msc-editor-title',
      },
      h('div', { className: 'msc-modal-head' },
        h('div', { className: 'msc-modal-titlewrap' },
          h('h2', { className: 'msc-modal-title', id: 'msc-editor-title' }, editing ? t('editEventTitle') : t('newEventTitle')),
          h('p', { className: 'msc-modal-sub' },
            h('span', null, t('sourceLabel')),
            h('span', { className: 'msc-source-badge' }, draft.source === 'chat' ? t('sourceChat') : t('sourceManual')))),
        h('button', {
          type: 'button',
          className: 'msc-icon-btn',
          title: t('close'),
          'aria-label': t('close'),
          disabled: busy,
          onClick: onClose,
        }, h(CloseIcon))),
      h('form', { className: 'msc-modal-body', onSubmit: submit, 'aria-busy': busy || undefined },
        h('div', { className: 'msc-form-grid' },
          h('div', { className: 'msc-field msc-field-wide' },
            h('label', { className: 'msc-label', htmlFor: 'msc-event-title' }, t('titleLabel')),
            h('input', {
              id: 'msc-event-title',
              className: 'msc-input',
              type: 'text',
              maxLength: 200,
              value: draft.title,
              placeholder: t('titlePlaceholder'),
              'data-autofocus': 'true',
              disabled: busy,
              onChange: event => change({ title: event.target.value }),
            })),
          h('div', { className: 'msc-field' },
            h('label', { className: 'msc-label', htmlFor: 'msc-event-date' }, t('dateLabel')),
            h('input', {
              id: 'msc-event-date',
              className: 'msc-input',
              type: 'date',
              value: draft.date,
              disabled: busy,
              onChange: event => change({ date: event.target.value }),
            })),
          h('div', { className: 'msc-field' },
            h('label', { className: 'msc-label', htmlFor: 'msc-event-category' }, t('categoryLabel')),
            h('select', {
              id: 'msc-event-category',
              className: 'msc-select',
              value: draft.category,
              disabled: busy,
              onChange: event => change({ category: event.target.value }),
            },
            Object.keys(CATEGORY_KEYS).map(category => h('option', {
              key: category,
              value: category,
            }, t(CATEGORY_KEYS[category]))))),
          h('div', { className: 'msc-field msc-field-wide' },
            h('label', { className: 'msc-checkline', htmlFor: 'msc-event-allday' },
              h('input', {
                id: 'msc-event-allday',
                className: 'msc-checkbox',
                type: 'checkbox',
                checked: draft.allDay,
                disabled: busy,
                onChange: event => change({ allDay: event.target.checked }),
              }),
              h('span', null, t('allDayLabel')))),
          draft.allDay
            ? null
            : h(React.Fragment, null,
              h('div', { className: 'msc-field' },
                h('label', { className: 'msc-label', htmlFor: 'msc-event-start' }, t('startLabel')),
                h('input', {
                  id: 'msc-event-start',
                  className: 'msc-input',
                  type: 'time',
                  step: 300,
                  value: draft.startTime,
                  disabled: busy,
                  onChange: event => change({ startTime: event.target.value }),
                })),
              h('div', { className: 'msc-field' },
                h('label', { className: 'msc-label', htmlFor: 'msc-event-end' }, t('endLabel')),
                h('input', {
                  id: 'msc-event-end',
                  className: 'msc-input',
                  type: 'time',
                  step: 300,
                  value: draft.endTime,
                  disabled: busy,
                  onChange: event => change({ endTime: event.target.value }),
                }))),
          h('p', { className: 'msc-hint msc-field-wide' }, draft.allDay ? t('timeHintAllDay') : t('timeHint')),
          h('div', { className: 'msc-field msc-field-wide' },
            h('label', { className: 'msc-label', htmlFor: 'msc-event-location' }, t('locationLabel')),
            h('input', {
              id: 'msc-event-location',
              className: 'msc-input',
              type: 'text',
              maxLength: 200,
              value: draft.location,
              placeholder: t('locationPlaceholder'),
              disabled: busy,
              onChange: event => change({ location: event.target.value }),
            })),
          h('div', { className: 'msc-field msc-field-wide' },
            h('label', { className: 'msc-label', htmlFor: 'msc-event-notes' }, t('notesLabel')),
            h('textarea', {
              id: 'msc-event-notes',
              className: 'msc-textarea',
              maxLength: 4000,
              value: draft.notes,
              placeholder: t('notesPlaceholder'),
              disabled: busy,
              onChange: event => change({ notes: event.target.value }),
            }))),
        error === null ? null : h('div', { className: 'msc-form-error', role: 'alert' }, error),
        h('div', { className: 'msc-modal-actions' },
          editing
            ? h('div', { className: 'msc-delete-confirm' },
              confirmingDelete
                ? h(React.Fragment, null,
                  h('span', { role: 'alert' }, t('deleteConfirm')),
                  h('button', {
                    type: 'button',
                    ref: confirmRef,
                    className: 'msc-btn msc-btn-danger msc-btn-confirm',
                    disabled: busy,
                    onClick: onDelete,
                  }, h(TrashIcon), t('confirmDelete')),
                  h('button', {
                    type: 'button',
                    className: 'msc-btn msc-btn-ghost',
                    disabled: busy,
                    onClick: () => setConfirmingDelete(false),
                  }, t('keepEvent')))
                : h('button', {
                  type: 'button',
                  className: 'msc-btn msc-btn-danger',
                  disabled: busy,
                  onClick: () => setConfirmingDelete(true),
                }, h(TrashIcon), t('delete')))
            : h('span', null),
          h('div', { className: 'msc-modal-actions-right' },
            h('button', {
              type: 'button',
              className: 'msc-btn',
              disabled: busy,
              onClick: onClose,
            }, t('cancel')),
            h('button', {
              type: 'submit',
              className: 'msc-btn msc-btn-primary',
              disabled: busy,
            }, busy ? t('saving') : t('save')))))))
    }

    function CalendarPanel({ t }) {
      const language = useLanguage()
      const [now, setNow] = useState(() => new Date())
      const [mode, setMode] = useState('month')
      const [anchor, setAnchor] = useState(() => startOfDay(new Date()))
      const [store, setStore] = useState({ loaded: false, events: [], error: null, updatedAt: null })
      const [refreshing, setRefreshing] = useState(false)
      const [notice, setNotice] = useState(null)
      const [editor, setEditor] = useState(null)
      const [editorBusy, setEditorBusy] = useState(false)
      const [editorError, setEditorError] = useState(null)
      const generation = useRef(0)
      const todayKey = dateKey(now)

      useEffect(() => {
        const timer = setInterval(() => setNow(new Date()), 60_000)
        return () => clearInterval(timer)
      }, [])

      const load = useCallback(async (options) => {
        const silent = options?.silent === true
        const ticket = ++generation.current
        if (!silent) setRefreshing(true)
        try {
          const payload = await requestState()
          if (ticket !== generation.current) return
          setStore({
            loaded: true,
            events: Array.isArray(payload?.events) ? payload.events : [],
            error: null,
            updatedAt: typeof payload?.updatedAt === 'string' ? payload.updatedAt : null,
          })
        } catch (error) {
          if (ticket !== generation.current) return
          setStore(previous => (silent && previous.loaded ? previous : { ...previous, error }))
        } finally {
          if (ticket === generation.current) setRefreshing(false)
        }
      }, [])

      useEffect(() => { void load() }, [load])

      useEffect(() => {
        const refresh = () => { void load({ silent: true }) }
        const interval = setInterval(() => {
          if (typeof document === 'undefined' || document.visibilityState === 'visible') refresh()
        }, 60_000)
        window.addEventListener('focus', refresh)
        return () => {
          clearInterval(interval)
          window.removeEventListener('focus', refresh)
        }
      }, [load])

      useEffect(() => {
        if (notice === null) return undefined
        const timer = setTimeout(() => setNotice(null), 5000)
        return () => clearTimeout(timer)
      }, [notice])

      const mutate = useCallback(async (payload) => {
        generation.current += 1
        setRefreshing(false)
        const result = await requestState({ method: 'POST', body: JSON.stringify(payload) })
        setStore({
          loaded: true,
          events: Array.isArray(result?.events) ? result.events : [],
          error: null,
          updatedAt: typeof result?.updatedAt === 'string' ? result.updatedAt : null,
        })
        return result
      }, [])

      const days = useMemo(() => {
        if (mode === 'month') return monthDays(anchor)
        if (mode === 'week') {
          const first = startOfWeek(anchor)
          return Array.from({ length: 7 }, (_, index) => addDays(first, index))
        }
        return [startOfDay(anchor)]
      }, [anchor, mode])

      const eventsByDate = useMemo(() => {
        const map = new Map()
        for (const event of store.events) {
          const list = map.get(event.date)
          if (list === undefined) map.set(event.date, [event])
          else list.push(event)
        }
        for (const list of map.values()) list.sort(compareEvents)
        return map
      }, [store.events])

      const visibleCount = useMemo(() => {
        if (days.length === 0) return 0
        const first = dateKey(days[0])
        const last = dateKey(days[days.length - 1])
        return store.events.filter(event => event.date >= first && event.date <= last).length
      }, [store.events, days])

      const period = useMemo(() => {
        if (mode === 'month') return monthTitle(anchor, language)
        if (mode === 'week') return weekTitle(anchor, language)
        return dayTitle(anchor, language)
      }, [anchor, language, mode])

      const shift = useCallback((direction) => {
        setAnchor((current) => {
          if (mode === 'month') return addMonths(current, direction)
          return addDays(current, direction * (mode === 'week' ? 7 : 1))
        })
      }, [mode])

      const goToday = useCallback(() => setAnchor(startOfDay(new Date())), [])

      const openCreate = useCallback((date, options) => {
        const day = typeof date === 'string' ? parseDateKey(date) : date
        const allDay = options?.allDay === true
        const start = options?.startTime ?? suggestedStart(day)
        const initial = {
          id: null,
          title: '',
          date: dateKey(day),
          allDay,
          startTime: allDay ? '09:00' : start,
          endTime: allDay ? '10:00' : defaultEnd(start),
          category: 'personal',
          location: '',
          notes: '',
          source: 'manual',
        }
        setEditorError(null)
        setEditor({ key: `create-${String(Date.now())}`, mode: 'create', initial })
      }, [])

      const openEdit = useCallback((event) => {
        const allDay = event.startTime === null
        const start = event.startTime ?? '09:00'
        setEditorError(null)
        setEditor({
          key: `edit-${event.id}`,
          mode: 'edit',
          initial: {
            id: event.id,
            title: event.title,
            date: event.date,
            allDay,
            startTime: start,
            endTime: event.endTime ?? defaultEnd(start),
            category: event.category,
            location: event.location ?? '',
            notes: event.notes ?? '',
            source: event.source ?? 'manual',
          },
        })
      }, [])

      const closeEditor = useCallback(() => {
        if (editorBusy) return
        setEditor(null)
        setEditorError(null)
      }, [editorBusy])

      const saveEditor = useCallback(async (payload) => {
        if (editor === null) return
        setEditorBusy(true)
        setEditorError(null)
        try {
          const action = editor.mode === 'create' ? 'create' : 'update'
          const body = { action, event: payload }
          if (action === 'update') body.id = editor.initial.id
          await mutate(body)
          setNotice({
            kind: 'success',
            text: t(action === 'create' ? 'savedCreated' : 'savedUpdated', { title: payload.title }),
          })
          setEditor(null)
        } catch (error) {
          setEditorError(describeError(error, t))
        } finally {
          setEditorBusy(false)
        }
      }, [editor, mutate, t])

      const deleteEditor = useCallback(async () => {
        if (editor === null || editor.initial.id === null) return
        setEditorBusy(true)
        setEditorError(null)
        try {
          await mutate({ action: 'delete', id: editor.initial.id })
          setNotice({ kind: 'success', text: t('deletedNotice', { title: editor.initial.title }) })
          setEditor(null)
        } catch (error) {
          setEditorError(describeError(error, t))
        } finally {
          setEditorBusy(false)
        }
      }, [editor, mutate, t])

      const openDay = useCallback((day) => {
        setAnchor(startOfDay(day))
        setMode('day')
      }, [])

      const openRelatedDay = useCallback((day) => {
        setAnchor(startOfDay(day))
        setMode('day')
      }, [])

      const createAt = useCallback((date, startTime) => openCreate(date, { startTime }), [openCreate])
      const createAllDay = useCallback((date) => openCreate(date, { allDay: true }), [openCreate])

      const currentDay = days.length === 1 ? days[0] : anchor
      const currentDayEvents = eventsByDate.get(dateKey(currentDay)) ?? []
      const headerCreateDate = mode === 'month'
        && anchor.getFullYear() === now.getFullYear()
        && anchor.getMonth() === now.getMonth()
        ? startOfDay(now)
        : anchor

      return h('div', { className: 'msc-page' },
        h('style', null, STYLES),
        h('div', { className: 'msc-scroll' },
          h('div', { className: 'msc-column' },
            h('header', { className: 'msc-header' },
              h('div', { className: 'msc-heading' },
                h('div', { className: 'msc-title-row' },
                  h('h1', { className: 'msc-title' }, t('title')),
                  h('span', { className: 'msc-count-pill', role: 'status' },
                    store.loaded ? t('count', { count: visibleCount }) : '—')),
                h('p', { className: 'msc-subtitle' }, t('subtitle'))),
              h('div', { className: 'msc-header-actions' },
                h('button', {
                  type: 'button',
                  className: 'msc-btn msc-btn-ghost',
                  disabled: refreshing,
                  onClick: () => { void load() },
                }, h(RefreshIcon), refreshing ? t('refreshing') : t('refresh')),
                h('button', {
                  type: 'button',
                  className: 'msc-btn msc-btn-primary',
                  onClick: () => openCreate(headerCreateDate),
                }, h(PlusIcon), t('newEvent')))),
            notice === null ? null : h('div', { className: 'msc-notice', 'data-kind': notice.kind, role: notice.kind === 'error' ? 'alert' : 'status' },
              h('span', null, notice.text),
              h('button', {
                type: 'button',
                className: 'msc-icon-btn',
                'aria-label': t('close'),
                title: t('close'),
                onClick: () => setNotice(null),
              }, h(CloseIcon, { size: 14 }))),
            store.error !== null && store.loaded
              ? h('div', { className: 'msc-error-card', role: 'alert' },
                h('span', null, t('loadFailed', { message: describeError(store.error, t) })),
                h('button', { type: 'button', className: 'msc-btn', onClick: () => { void load() } }, t('retry')))
              : null,
            h(CalendarToolbar, {
              mode,
              period,
              t,
              onModeChange: setMode,
              onShift: shift,
              onToday: goToday,
            }),
            store.loaded === false
              ? (store.error === null
                ? h('div', { className: 'msc-loading' }, t('loading'))
                : h('div', { className: 'msc-error-card', role: 'alert' },
                  h('span', null, t('loadFailed', { message: describeError(store.error, t) })),
                  h('button', { type: 'button', className: 'msc-btn', onClick: () => { void load() } }, t('retry'))))
              : h(React.Fragment, null,
                store.events.length === 0
                  ? h('div', { className: 'msc-empty-banner' },
                    h(CalendarIcon, { size: 18 }),
                    h('div', null,
                      h('strong', null, t('emptyTitle')),
                      h('span', null, t('emptyHint'))))
                  : visibleCount === 0
                    ? h('div', { className: 'msc-empty-banner' },
                      h(CalendarIcon, { size: 18 }),
                      h('div', null,
                        h('strong', null, t('noEventsInView')),
                        h('span', null, t('noEventsInViewHint'))))
                    : null,
                mode === 'month'
                  ? h(MonthView, {
                    anchor,
                    days,
                    eventsByDate,
                    language,
                    todayKey,
                    t,
                    onOpenDay: openRelatedDay,
                    onOpenEvent: openEdit,
                    onCreate: openCreate,
                  })
                  : mode === 'week'
                    ? h(TimeGrid, {
                      days,
                      eventsByDate,
                      language,
                      todayKey,
                      now,
                      t,
                      singleDay: false,
                      onOpenDay: openRelatedDay,
                      onOpenEvent: openEdit,
                      onCreateAt: createAt,
                      onCreateAllDay: createAllDay,
                    })
                    : h(DayView, {
                      day: currentDay,
                      events: currentDayEvents,
                      eventsByDate,
                      language,
                      todayKey,
                      now,
                      t,
                      onOpenDay: openRelatedDay,
                      onOpenEvent: openEdit,
                      onCreateAt: createAt,
                      onCreateAllDay: createAllDay,
                      onCreate: openCreate,
                    })),
            h('p', { className: 'msc-footnote' }, t('storageHint'))),
          ),
        editor === null
          ? null
          : h(EventEditor, {
            key: editor.key,
            t,
            initial: editor.initial,
            editing: editor.mode === 'edit',
            busy: editorBusy,
            serverError: editorError,
            onClose: closeEditor,
            onSave: saveEditor,
            onDelete: deleteEditor,
          }))
    }

    return {
      inject: ['slots', 'locale'],
      apply(ctx) {
        ctx.effect(() => ctx.locale.register(NS, 'zh', zh), 'my-schedule: zh dictionary')
        ctx.effect(() => ctx.locale.register(NS, 'en', en), 'my-schedule: en dictionary')
        const t = ctx.locale.bind(NS)

        ctx.slots.inject('main', () => ctx.slots.register({
          name: 'main',
          key: PANEL_ID,
          locale: NS,
        }, CalendarPanel))

        ctx.slots.inject('sidebar.panellist', () => ctx.slots.register({
          name: 'sidebar.panellist',
          id: PANEL_ID,
          order: 12,
          label: () => t('panel'),
          locale: NS,
        }, ScheduleIcon))
      },
    }
  },
})
